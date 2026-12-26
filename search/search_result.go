package search

type Link struct {
	Title       string `json:"title"`
	URL         string `json:"url"`
	Description string `json:"description"`
}

type SearchResult struct {
	URL        string   `json:"url"`
	Title      string   `json:"title"`
	Desc       string   `json:"desc"`
	Domain     string   `json:"domain"`
	Type       string   `json:"type,omitempty"`
	Thumbnail  string   `json:"thumbnail,omitempty"`
	SiteName   string   `json:"siteName,omitempty"`
	Author     string   `json:"author,omitempty"`
	Related    []Link   `json:"related,omitempty"`
	Breadcrumb []string `json:"breadcrumb,omitempty"`
}
