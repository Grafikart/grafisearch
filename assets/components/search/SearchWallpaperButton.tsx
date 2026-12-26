import { useSignal } from "@preact/signals";
import { ButtonIcon } from "/components/ButtonIcon.tsx";
import { WallpaperIcon } from "/components/icons.tsx";
import { jsonFetch } from "/functions/http.ts";

const storageKey = "grafisearch-wallpaper";
const baseWallpaper = "/images/wallpaper.jpg";

type WallpaperState = {
  time: number;
  url: string;
};

// Set the wallpaper from the local storage
const storageValue = localStorage.getItem(storageKey);
const state = storageValue
  ? (JSON.parse(storageValue) as WallpaperState)
  : { time: 0, url: baseWallpaper };
document.body.style.backgroundImage = `url(${state.url})`;

// If the wallpaper is stale, fetch a new one
const today = new Date();
today.setHours(0, 0, 0, 0);
if (today.getDate() !== new Date(state.time).getDate()) {
  void applyBingWallpaper();
}

// Reset the wallpaper to the base wallpaper
function resetWallpaper() {
  state.url = baseWallpaper;
  state.time = today.getTime();
  localStorage.setItem(storageKey, JSON.stringify(state));
  document.body.style.backgroundImage = `url(${baseWallpaper})`;
}

async function applyBingWallpaper() {
  try {
    const { wallpaper } = await jsonFetch<{ wallpaper: string }>("/api/wallpaper");
    state.url = wallpaper;
    state.time = today.getTime();
    localStorage.setItem(storageKey, JSON.stringify(state));
    document.body.style.backgroundImage = `url(${wallpaper})`;
  } catch (e) {
    console.error(e);
  }
}

/**
 * Toggle button that switch the wallpaper
 */
export function SearchWallpaperButton() {
  const isLoading = useSignal(false);
  const toggleWallpaper = () => {
    if (state.url === baseWallpaper) {
      isLoading.value = true;
      void applyBingWallpaper().finally(() => (isLoading.value = false));
    } else {
      resetWallpaper();
    }
  };

  return (
    <ButtonIcon
      onClick={toggleWallpaper}
      isLoading={isLoading.value}
      className="absolute top-4 right-4 z-20 opacity-0 transition-opacity duration-300 after:absolute after:-inset-4 after:rounded-full hover:opacity-100 focus-visible:opacity-100"
    >
      <WallpaperIcon />
    </ButtonIcon>
  );
}
