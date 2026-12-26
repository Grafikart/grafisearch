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
  const hasRelated = result.related && result.related.length > 0;

  if (isYoutubeURL) {
    source = result.author ? result.author.replace("YouTube · ", "") : "YouTube";
    thumbnail = youtubeThumbnail(result.url);
    return <article class="grid grid-cols-[125px_1fr] relative gap-2 items-center">
      <img
        class="aspect-video rounded-[5px] object-cover w-full"
        src={thumbnail ?? ""}
        alt=""
      />
      <div class="grid grid-cols-1 gap-y-1">
        <div class="text-xs/tight flex items-center gap-2">
          <img class="size-4 object-cover" src={favicon} alt="" />
          {siteName}
        </div>
        <a
          rel="noopener noreferrer"
          class="text-sm/tight text-accent visited:text-visited-link overlay line-clamp-2 text-ellipsis"
          href={result.url}
          dangerouslySetInnerHTML={{ __html: result.title.replace('- YouTube', '') }}
        />
        <div class="truncate text-xs/tight text-result-url">{source}</div>
      </div>
    </article>
  }

  return (
    <article
      class={clsx(
        SearchItemClassName,
        "relative flex flex-col gap-1 rounded-sm border border-transparent isolate",
      )}
    >
      <div
        class="flex items-center gap-2"
      >
        <div class="row-span-2 row-start-1 grid size-7 place-items-center rounded-sm bg-white/10 ">
          <img class="size-5 object-cover" src={favicon} alt="" />
        </div>
        <div>
          <div class="text-sm/tight">{siteName}</div>
          <div class="truncate text-xs/tight text-result-url">{source}</div>
        </div>
      </div>
      <a
        class="overlay line-clamp-1 text-lg/tight font-normal text-accent visited:text-visited-link hover:underline"
        rel="noopener noreferrer"
        href={result.url}
        dangerouslySetInnerHTML={{ __html: result.title }}
      />
      {description && <p
        class="line-clamp-3 max-w-150 text-sm/normal [&_em]:font-bold [&_em]:not-italic"
        dangerouslySetInnerHTML={{ __html: description }}
      />}
      {hasRelated && (
        <div class="mt-2 grid w-full max-w-lg grid-cols-2 gap-x-8 gap-y-4 text-sm/normal">
          {result.related!.map((link) => (
            <div
              class="relative z-3 text-accent isolate"
              key={link.url}
            >
              <a class="block font-normal overlay visited:text-visited-link text-base"
                rel="noopener noreferrer"
                href={link.url}
              >
                {link.title}
              </a>
              {link.description && <span class="line-clamp-2 text-ink text-sm/tight">{link.description}</span>}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
