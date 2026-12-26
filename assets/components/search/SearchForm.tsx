import { type Signal, useComputed, useSignal } from "@preact/signals";
import clsx from "clsx";
import type { GenericEventHandler, KeyboardEventHandler } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { buttonLoadingClasses } from "/components/ButtonIcon.tsx";
import { SearchIcon } from "/components/icons.tsx";

type Props = {
  onSearch: (query: string) => void;
  defaultValue?: string;
  isLoading: Signal<boolean>;
};

export function SearchForm({ onSearch, defaultValue, isLoading }: Props) {
  const isMultiline = useSignal(false);
  const inputRef = useRef<HTMLDivElement>(null);

  const onSubmit = (e: Event) => {
    e.preventDefault();
    onSearch(inputRef.current?.innerText ?? "");
  };

  const className = useComputed(() =>
    clsx(
      "relative z-10 flex w-full max-w-150 items-stretch border border-transparent bg-page opacity-85 shadow-[0_2px_4px_var(--color-search-shadow)] transition-[border-color,box-shadow] duration-300 [view-transition-name:search-form] focus-within:border-ink focus-within:ring-4 focus-within:ring-focus-ring focus-within:shadow-none",
      isMultiline.value ? "self-start rounded-[20px]" : "rounded-[52px]",
    ),
  );

  // Submit on enter (since we use a contenteditable element, we need to handle it manually)
  const handleKeyDown: KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      onSubmit(e);
    }
  };

  // Detect multiline input to add a new class on the form
  const handleInput: GenericEventHandler<HTMLDivElement> = (e) => {
    isMultiline.value = e.currentTarget.innerText.trim().includes("\n");
  };

  // Insert the right content inside the div
  useEffect(() => {
    if (!inputRef.current) return;
    inputRef.current.innerHTML = defaultValue ?? "";
  }, []);

  return (
    <form action="#" className={className} onSubmit={onSubmit}>
      <div
        ref={inputRef}
        role="textbox"
        contentEditable
        autoFocus
        class="w-full bg-transparent p-4 text-ink outline-none"
        onKeyDown={handleKeyDown}
        onInput={handleInput}
      />
      <button
        type="submit"
        aria-busy={isLoading.value}
        class={clsx(
          "relative mx-[0.3rem] mt-2 flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center pr-2 text-accent transition-colors duration-300 hover:text-ink focus:text-ink [&>svg]:transition-opacity [&>svg]:duration-300",
          buttonLoadingClasses,
        )}
        tabIndex={-1}
      >
        <SearchIcon />
      </button>
    </form>
  );
}
