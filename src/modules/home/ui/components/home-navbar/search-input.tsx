"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const SearchInput = () => (
  <Suspense fallback={<Skeleton className="h-10 w-full max-w-[600px] rounded-full" />}>
    <SearchInputSuspense />
  </Suspense>
);

const SearchInputSuspense = () => {
  const router = useRouter();
  const query = useSearchParams().get("query") ?? "";
  const [value, setValue] = useState(query);

  useEffect(() => setValue(query), [query]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;

    router.push(`/search?${new URLSearchParams({ query: trimmed })}`);
  };

  return (
    <form className="flex w-full max-w-[600px]" onSubmit={onSubmit}>
      <div className="relative w-full">
        <input
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search"
          aria-label="Search"
          maxLength={200}
          className="w-full pl-4 py-2 pr-12 rounded-l-full border focus:outline-none
                    focus:border-blue-500"
        />
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full size-8"
            onClick={() => setValue("")}
          >
            <XIcon className="text-gray-500" />
          </Button>
        )}
      </div>
      <button
        type="submit"
        aria-label="Search"
        disabled={!value.trim()}
        className="px-5 py-2.5 bg-gray-100 border border-l-0 rounded-r-full hover:bg-gray-200
            disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <SearchIcon className="size-5" />
      </button>
    </form>
  );
};
