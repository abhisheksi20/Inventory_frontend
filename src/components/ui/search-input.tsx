"use client";

import { Search, X } from "lucide-react";
import * as React from "react";
import { cn } from "cn";

import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

type SearchInputProps = Omit<React.ComponentProps<typeof Input>, "type"> & {
  loading?: boolean;
  onClear?: () => void;
};

function SearchInput({
  className,
  value,
  loading = false,
  onClear,
  disabled,
  ...props
}: SearchInputProps) {
  const hasValue = value !== undefined && String(value).length > 0;
  const showClear = hasValue && !loading && onClear;

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="text"
        role="searchbox"
        value={value}
        disabled={disabled}
        className={cn("pl-8", (loading || showClear) && "pr-9", className)}
        {...props}
      />
      {(loading || showClear) && (
        <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center">
          {loading ? (
            <Spinner aria-label="Searching" />
          ) : (
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
              onClick={onClear}
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export { SearchInput };