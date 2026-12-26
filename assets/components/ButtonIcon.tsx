import clsx from "clsx";
import { type ComponentChildren } from "preact";

export const buttonLoadingClasses =
  "aria-busy:before:absolute aria-busy:before:top-1/2 aria-busy:before:left-1/2 aria-busy:before:size-5 aria-busy:before:-translate-1/2 aria-busy:before:animate-spin aria-busy:before:rounded-full aria-busy:before:border-t-[3px] aria-busy:before:border-r-[3px] aria-busy:before:border-t-current aria-busy:before:border-r-transparent aria-busy:[&>svg]:opacity-0";

interface Props {
  children: ComponentChildren;
  onClick: () => void;
  className?: string;
  isLoading?: boolean;
}

export function ButtonIcon({ children, onClick, className, isLoading }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-busy={isLoading}
      class={clsx(
        "grid size-8 cursor-pointer place-items-center rounded-full bg-surface-hover text-ink [&>svg]:size-5 [&>svg]:transition-opacity [&>svg]:duration-300",
        buttonLoadingClasses,
        className,
      )}
    >
      {children}
    </button>
  );
}
