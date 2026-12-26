import { useLocation } from "preact-iso";
import { withViewTransition } from "../functions/dom.ts";
import { useSearchResults } from "../hooks/useSearchResults.tsx";
import { Timer } from "../components/Timer.tsx";
import { SearchForm } from "../components/search/SearchForm.tsx";
import { SearchItem } from "../components/search/SearchItem.tsx";
import { SearchWallpaperButton } from "../components/search/SearchWallpaperButton.tsx";
import { useArrowNavigation } from "../hooks/useArrowNavigation.ts";

export function SearchPage() {
  const location = useLocation();
  const { columns, query, isFetching, component } = useSearchResults(location);
  useArrowNavigation();

  const onSearch = (q: string) => {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set("q", q);
    withViewTransition(() => location.route(url.toString()));
  };

  const showWallpaperSwitcher = !query;

  return (
    <>
      <header class="sticky inset-x-0 top-0 z-10 mb-8 flex items-center justify-center gap-4 p-4 min-[900px]:px-12 [.has-results_&]:h-20 [.has-results_&]:justify-start [.has-results_&]:bg-linear-45/srgb [.has-results_&]:from-header-start [.has-results_&]:to-header-end [.has-results_&]:backdrop-blur-[3px]">
        <SearchForm onSearch={onSearch} defaultValue={query} isLoading={isFetching} />
        {component.value}
        <Timer />
      </header>
      {showWallpaperSwitcher && <SearchWallpaperButton />}
      <main class="relative grid grid-cols-1 transition-all duration-300 min-[900px]:grid-cols-2">
        {columns.value.map((column, index) => (
          <div
            class="search-column grid grid-cols-1 content-start gap-8 border-r border-divider px-4 last:border-r-0 min-[900px]:px-12"
            key={index}
          >
            {column.map((result, k) => (
              <SearchItem result={result} key={k} />
            ))}
          </div>
        ))}
      </main>
    </>
  );
}
