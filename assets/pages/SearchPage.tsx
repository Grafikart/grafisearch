import { Fragment } from "preact";
import { useLocation } from "preact-iso";
import { Timer } from "../components/Timer.tsx";
import { SearchForm } from "../components/search/SearchForm.tsx";
import { SearchItem } from "../components/search/SearchItem.tsx";
import { SearchWallpaperButton } from "../components/search/SearchWallpaperButton.tsx";
import { withViewTransition } from "../functions/dom.ts";
import { useArrowNavigation } from "../hooks/useArrowNavigation.ts";
import { SearchResult, useSearchResults } from "../hooks/useSearchResults.tsx";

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
        <SearchForm
          onSearch={onSearch}
          defaultValue={query}
          isLoading={isFetching}
        />
        {component.value}
        <Timer />
      </header>
      {showWallpaperSwitcher && <SearchWallpaperButton />}
      <main class="relative grid grid-cols-1 transition-all duration-300 min-[900px]:grid-cols-2">
        {columns.value.map((column, index) => (
          <SerpColumn key={index} items={column} />
        ))}
      </main>
    </>
  );
}

function SerpColumn({ items }: { items: SearchResult[] }) {
  const [basicItems, videos] = items.reduce(
    (acc, item) => {
      if (item.type === "video") {
        acc[1].push(item);
      } else {
        acc[0].push(item);
      }
      return acc;
    },
    [[], []] as [SearchResult[], SearchResult[]],
  );
  return (
    <div class="@container search-column grid grid-cols-1 content-start gap-8 border-r border-divider px-4 last:border-r-0 min-[900px]:px-12">
      {basicItems.map((item, k) => (
        <Fragment key={k}>
          <SearchItem result={item} key={k} />
          {k === 1 && videos.length > 0 && (
            <div class="grid @lg:grid-cols-2 gap-4">
              {videos.map((video, k) => (
                <SearchItem key={k} result={video} />
              ))}
            </div>
          )}
        </Fragment>
      ))}
    </div>
  );
}
