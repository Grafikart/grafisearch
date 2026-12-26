package search

import (
	"context"
	"errors"
	"fmt"
	"grafikart/grafisearch/utils"
	"html"
	"net/http"
	"net/url"
	"strings"

	"github.com/PuerkitoBio/goquery"
)

// Retrive search result from brave SERP
func GetBraveResults(ctx context.Context, q string) ([]SearchResult, error) {
	searchUrl := fmt.Sprintf("https://search.brave.com/search?q=%s", url.QueryEscape(q))
	res, err := utils.Fetch(ctx, searchUrl)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	doc, err := goquery.NewDocumentFromReader(res.Body)

	if err != nil {
		return nil, err
	}

	results := []SearchResult{}
	sel := doc.Find("#mixed-main > div.snippet:not(.standalone)")
	urls := make(map[string]int)

	// Find natural results
	for i := range sel.Nodes {
		item := sel.Eq(i)
		if item.Closest(".video-cluster-grid").Length() > 0 {
			continue
		}
		a := item.Find("a")
		title := utils.StringOrEmpty(item.Find(".title").First().Html())

		if title == "" {
			continue
		}

		desc := item.Find(".snippet-description")
		link := a.AttrOr("href", "")
		cite := item.Find(".snippet-url").First().Text()
		address, path, _ := strings.Cut(cite, "›")
		siteName := item.Find(".site-name-content > div").First()

		// Brave obfuscate link now : https://brave.com/blog/google-goto-anti-scraping/
		if strings.HasPrefix(link, "/go/v1/") {
			_, token, _ := strings.Cut(link, "/go/v1/")
			link = fmt.Sprintf("/api/brave/redirect?referer=%s&token=%s", url.QueryEscape(searchUrl), token)
		} else {
			// Skip unreachable links
			if link == "" || link == "#" || strings.HasPrefix(link, "/") {
				continue
			}
			link = utils.UrlUnescape(link)
		}

		u, err := url.Parse(link)
		if err != nil {
			continue
		}
		domain := u.Host
		// For obfuscated link, extract domain from the <cite> breadcrumb
		if strings.HasPrefix(u.Path, "/api/brave/redirect") {
			address = strings.TrimSpace(address)
			if !strings.Contains(address, "://") {
				address = "https://" + address
			}
			if siteURL, err := url.Parse(address); err == nil && siteURL.Hostname() != "" {
				domain = siteURL.Hostname()
			}
		}
		_, linkAlreadyListed := urls[link]
		if !isBlockedSite(domain) && !linkAlreadyListed {
			urls[link] = 1
			breadcrumb := []string{domain}
			for segment := range strings.SplitSeq(path, "›") {
				if segment = strings.TrimSpace(segment); segment != "" {
					breadcrumb = append(breadcrumb, segment)
				}
			}
			result := SearchResult{
				URL:        link,
				Title:      title,
				Desc:       utils.StringOrEmpty(desc.Html()),
				Domain:     domain,
				Breadcrumb: breadcrumb,
				SiteName:   utils.StringOrEmpty(siteName.Html()),
				Related:    extractRelated(item),
			}
			results = append(results, result)
		}
	}

	// Extract videos
	results = append(results, extractVideos(doc.Find(".video-cluster-grid"))...)

	return results, err
}

func extractVideos(root *goquery.Selection) []SearchResult {
	results := []SearchResult{}

	for _, card := range root.ChildrenFiltered("a.enrichment-card-item[href]").EachIter() {
		href := strings.TrimSpace(card.AttrOr("href", ""))
		link, err := url.Parse(href)
		if err != nil || link.Hostname() == "" || (link.Scheme != "https" && link.Scheme != "http") {
			continue
		}

		img := card.Find("img").AttrOr("src", "")

		content := card.Find(".enrichment-card-content").First()
		title := strings.TrimSpace(content.Find(".enrichment-card-site + div").First().Text())
		if title == "" {
			continue
		}
		results = append(results, SearchResult{
			URL:       href,
			Title:     html.EscapeString(title),
			Domain:    link.Hostname(),
			SiteName:  strings.TrimSpace(content.Find(".enrichment-card-site span").First().Text()),
			Author:    strings.TrimSpace(content.Find(".enrichment-card-metadata span").First().Text()),
			Thumbnail: img,
			Type:      "video",
		})
	}
	return results
}

func extractRelated(root *goquery.Selection) []Link {
	links := []Link{}

	nodes := root.Find(".result-cluster > .snippet")

	for i := range nodes.Nodes {
		node := nodes.Eq(i)
		links = append(links, Link{
			Title:       node.Find(".title").Text(),
			Description: node.Find(".description").Text(),
			URL:         node.Find("a").First().AttrOr("href", ""),
		})

	}

	return links
}

// Resolve an obfuscated brave link into its original URL
func ResolveBraveLink(token, referer string) (string, error) {
	raw := "https://search.brave.com/go/v1/" + token
	client := &http.Client{
		CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}
	for _, method := range []string{http.MethodHead, http.MethodGet} {
		req, err := http.NewRequest(method, raw, nil)
		if err != nil {
			return "", err
		}
		req.Header.Set("Referer", referer)

		res, err := client.Do(req)
		if err != nil {
			return "", err
		}
		location := res.Header.Get("Location")
		_ = res.Body.Close()
		if location == "" {
			continue
		}
		abs, err := res.Request.URL.Parse(location)
		if err != nil {
			return "", err
		}
		return abs.String(), nil
	}
	return "", errors.New("no Location header")
}
