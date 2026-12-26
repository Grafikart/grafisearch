import { SearchResult } from "../../hooks/useSearchResults.tsx";
import { domainName } from "../../functions/string.ts";
import { youtubeThumbnail } from "../../functions/youtube.ts";
import clsx from "clsx";

export const SearchItemClassName = "search-result" as const;

export function SearchItem({ result }: { result: SearchResult }) {
  const favicon = `https://external-content.duckduckgo.com/ip3/${result.domain}.ico`;
  const isYoutubeURL = result.url.startsWith("https://www.youtube.com/watch");
  const siteName = result.siteName ?? domainName(result.url);
  let description = result.desc;
  let thumbnail: string | null = null;
  let source = result.breadcrumb
    ? result.breadcrumb.join("/")
    : result.url.replace("https://", "").replace("www.", "").replace(/\/$/, "");

  if (isYoutubeURL) {
    source = result.author ? result.author.replace("YouTube · ", "") : "YouTube";
    thumbnail = youtubeThumbnail(result.url);
  }

  const hasRelated = result.related && result.related.length > 0;

  return (
    <article
      class={clsx(
        SearchItemClassName,
        "relative flex flex-col gap-1 rounded-sm border border-transparent isolate",
        isYoutubeURL && "pl-[calc(125px+1rem+0.6rem)]",
      )}
    >
      {thumbnail && (
        <img
          class="absolute top-1/2 left-[0.6rem] h-[70px] w-[125px] -translate-y-1/2 rounded-[5px] object-cover"
          src={thumbnail}
          alt=""
        />
      )}
      <div
        class={clsx(
          "grid items-center gap-x-3 gap-y-1 leading-tight",
          isYoutubeURL ? "grid-cols-1" : "grid-cols-[--spacing(7)_minmax(0,1fr)]",
        )}
      >
        {!isYoutubeURL && (
          <div class="row-span-2 row-start-1 grid size-7 place-items-center overflow-hidden rounded-full bg-favicon">
            <img class="size-6 object-cover" src={favicon} alt="" />
          </div>
        )}
        <div class="text-sm/tight">{siteName}</div>
        <div class="truncate text-xs/tight text-result-url">{source}</div>
      </div>
      <a
        class="overlay line-clamp-1 text-lg/tight font-normal text-accent visited:text-visited-link hover:underline"
        rel="noopener noreferrer"
        href={result.url}
        dangerouslySetInnerHTML={{ __html: result.title }}
      />
      <p
        class="line-clamp-3 max-w-150 text-sm/normal [&_em]:font-bold [&_em]:not-italic"
        dangerouslySetInnerHTML={{ __html: description }}
      />
      {hasRelated && (
        <div class="mt-3 grid w-full max-w-lg grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-x-8 gap-y-4 text-sm/normal">
          {result.related!.map((link) => (
            <div
              class="relative z-3 text-accent isolate"
              key={link.url}
            >
              <a class="block font-semibold overlay visited:text-visited-link "
                rel="noopener noreferrer"
                href={link.url}
              >
                {link.title}
              </a>
              {link.description && <span class="line-clamp-2 text-ink">{link.description}</span>}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
