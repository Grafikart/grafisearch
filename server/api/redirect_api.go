package api

import (
	"errors"
	"grafikart/grafisearch/search"
	"net/http"
)

// Redirect a brave token to the target link
func RedirectBraveLink(w http.ResponseWriter, r *http.Request) {
	referer := r.URL.Query().Get("referer")
	token := r.URL.Query().Get("token")

	if referer == "" {
		serveError(w, errors.New("Cannot redirect without referer"))
		return
	}

	if token == "" {
		serveError(w, errors.New("Cannot redirect without token"))
		return
	}

	link, err := search.ResolveBraveLink(token, referer)

	if err != nil {
		serveError(w, err)
		return
	}

	http.Redirect(w, r, link, http.StatusFound)
}
