"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { ListSkeleton } from "@/components/ui/skeleton";
import { listLowStock } from "@/features/inventory/api/inventory.api";
import { formatDecimal } from "@/features/inventory/utils/decimal";

export function ReorderList() {
  const rows = useQuery({
    queryKey: ["inventory", "low-stock"],
    queryFn: listLowStock,
  });

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-5">
      <div>
        <Link href="/inventory" className="text-sm font-medium">
          Inventory
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Reorder</h1>
        <p className="text-sm text-muted-foreground">
          Tracked products at or under their low-stock level.
        </p>
      </div>
      {rows.isPending ? <ListSkeleton label="Loading reorder list" /> : null}
      {rows.data && rows.data.data.length === 0 ? (
        <p className="rounded-none border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          Nothing is waiting to be reordered.
        </p>
      ) : null}
      <ul className="grid gap-2">
        {(rows.data?.data ?? []).map((product) => (
          <li key={product.id}>
            <Link
              href={`/inventory/${product.id}`}
              className="flex items-center justify-between rounded-none border border-border bg-card px-4 py-3 text-sm"
            >
              <span>
                {product.name}
                <span className="text-muted-foreground"> · {product.sku}</span>
              </span>
              <span>
                {formatDecimal(product.current_stock, 2)} / {formatDecimal(product.low_stock_threshold, 2)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
