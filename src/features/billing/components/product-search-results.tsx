"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { PopoverSearchFooter } from "@/components/ui/popover-search-footer";
import { Spinner } from "@/components/ui/spinner";
import { billItemActionBarClass, billItemCheckboxClass } from "@/features/billing/components/bill-editor-styles";
import type { Product } from "@/features/inventory/schemas/product";
import { formatDecimal } from "@/features/inventory/utils/decimal";
import { usePopoverLoadMore } from "@/lib/hooks/use-popover-load-more";
import { cn } from "cn";

const PRODUCT_ROW_HEIGHT = 76;

type ProductSearchResultsProps = {
  query: string;
  matches: Product[];
  searching: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  pickedIds: Set<string>;
  onTogglePick: (productId: string) => void;
  onAdd: () => void;
  onClearPick: () => void;
};

export function ProductSearchResults({
  query,
  matches,
  searching,
  hasMore,
  loadingMore,
  onLoadMore,
  pickedIds,
  onTogglePick,
  onAdd,
  onClearPick,
}: ProductSearchResultsProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const onScroll = usePopoverLoadMore(hasMore, loadingMore, onLoadMore);

  const virtualizer = useVirtualizer({
    count: matches.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => PRODUCT_ROW_HEIGHT,
    overscan: 6,
  });

  if (!query) {
    return null;
  }
  if (searching && matches.length === 0) {
    return (
      <p className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
        <Spinner />
        Searching
      </p>
    );
  }
  if (matches.length === 0) {
    return (
      <p className="px-3 py-2 text-sm text-muted-foreground">No products match that search.</p>
    );
  }

  const pickCount = pickedIds.size;
  const virtualItems = virtualizer.getVirtualItems();

  return (
    <div className="grid gap-0">
      <div
        ref={parentRef}
        className="max-h-64 overflow-y-auto p-2"
        onScroll={onScroll}
        aria-label="Product search results"
      >
        <ul
          className="relative w-full"
          style={{ height: virtualizer.getTotalSize() }}
        >
          {virtualItems.map((virtualRow) => {
            const product = matches[virtualRow.index];
            const checked = pickedIds.has(product.id);
            return (
              <li
                key={product.id}
                className="absolute left-0 top-0 w-full pb-1.5"
                style={{
                  height: virtualRow.size,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                <label
                  className={cn(
                    "flex h-[calc(100%-0.375rem)] cursor-pointer items-center gap-3 rounded-none border px-3 py-2.5 text-sm transition-colors",
                    checked
                      ? "border-foreground/35 bg-secondary/30"
                      : "border-foreground/15 bg-card hover:bg-secondary/20",
                  )}
                >
                  <input
                    type="checkbox"
                    className={billItemCheckboxClass}
                    checked={checked}
                    onChange={() => onTogglePick(product.id)}
                  />
                  <span className="min-w-0">
                    <span className="font-medium">{product.name}</span>
                    <span className="text-muted-foreground"> · {product.sku}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {formatDecimal(product.current_stock, 2)} in stock
                      {product.hsn_code ? ` · HSN ${product.hsn_code}` : ""}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <PopoverSearchFooter hasMore={hasMore} loadingMore={loadingMore} />
      </div>
      <div className={cn(billItemActionBarClass, "px-3 pb-2")} aria-live="polite">
        <div
          className={cn(
            "flex w-full flex-wrap items-center justify-between gap-2 transition-opacity duration-150",
            pickCount === 0 && "pointer-events-none opacity-0",
          )}
          aria-hidden={pickCount === 0}
        >
          <span className="text-sm text-muted-foreground">
            {pickCount} product{pickCount === 1 ? "" : "s"} to add
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              onClick={onClearPick}
            >
              Deselect all
            </button>
            <Button type="button" size="sm" onClick={onAdd}>
              Add to bill
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}