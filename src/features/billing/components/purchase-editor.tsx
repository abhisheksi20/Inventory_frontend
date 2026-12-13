"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { Spinner } from "@/components/ui/spinner";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { CardsSkeleton } from "@/components/ui/skeleton";
import {
  cancelPurchase,
  confirmPurchase,
  getPurchase,
  savePurchase,
} from "@/features/billing/api/billing.api";
import { useSupplierSearch } from "@/features/billing/api/billing.queries";
import type { Purchase, Supplier } from "@/features/billing/schemas/billing";
import { PopoverSearchFooter } from "@/components/ui/popover-search-footer";
import { usePopoverLoadMore } from "@/lib/hooks/use-popover-load-more";
import { flattenPagedData } from "@/lib/utils/infinite-query";
import { useProductList } from "@/features/inventory/api/inventory.queries";
import { formatDecimal } from "@/features/inventory/utils/decimal";
import { ApiError } from "@/lib/api-client/client";

const selectClass = "h-8 w-full rounded-none border border-input bg-card px-2 text-sm";
const cardClass = "grid gap-3 rounded-none border border-border bg-card p-5 shadow-md";

type DraftLine = { key: string; productId: string; name: string; quantity: string; rate: string };

export function PurchaseEditor({ purchaseId }: { purchaseId?: string }) {
  if (!purchaseId) {
    return <PurchaseDraft purchase={null} />;
  }
  return <ExistingPurchase purchaseId={purchaseId} />;
}

function ExistingPurchase({ purchaseId }: { purchaseId: string }) {
  const purchase = useQuery({
    queryKey: ["billing", "purchases", purchaseId],
    queryFn: () => getPurchase(purchaseId),
  });
  if (purchase.isPending) {
    return <CardsSkeleton label="Loading purchase" />;
  }
  if (!purchase.data) {
    return <p className="text-sm text-destructive">This purchase could not be loaded.</p>;
  }
  return <PurchaseDraft purchase={purchase.data} />;
}

function PurchaseDraft({ purchase }: { purchase: Purchase | null }) {
  const products = useProductList({
    page: 1,
    page_size: 100,
    status: "active",
    sort_by: "name",
    sort_order: "asc",
  });
  const queryClient = useQueryClient();
  const catalog = products.data?.data ?? [];
  const [picked, setPicked] = useState<Supplier | null>(
    purchase?.supplier_id
      ? {
          id: purchase.supplier_id,
          name: purchase.supplier_name,
          phone: purchase.supplier_phone,
          address: purchase.supplier_address,
          state: purchase.supplier_state,
          gstin: purchase.supplier_gstin,
        }
      : null,
  );
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const supplierSearch = useSupplierSearch(deferred);
  const supplierMatches = flattenPagedData(supplierSearch.data?.pages);
  const supplierScroll = usePopoverLoadMore(
    supplierSearch.hasNextPage ?? false,
    supplierSearch.isFetchingNextPage,
    () => {
      if (supplierSearch.hasNextPage && !supplierSearch.isFetchingNextPage) {
        void supplierSearch.fetchNextPage();
      }
    },
  );
  const [lines, setLines] = useState<DraftLine[]>(
    purchase && purchase.lines.length > 0
      ? purchase.lines.map((line) => ({
          key: line.id,
          productId: line.product_id,
          name: line.name,
          quantity: line.quantity,
          rate: line.rate,
        }))
      : [{ key: "line-1", productId: "", name: "", quantity: "1", rate: "" }],
  );
  const [saved, setSaved] = useState(purchase);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "save" | "confirm" | "cancel">(null);
  const issued = saved !== null && saved.status !== "draft";

  function payload() {
    return {
      supplier_id: picked?.id ?? null,
      lines: lines
        .filter((line) => line.productId)
        .map((line) => ({
          product_id: line.productId,
          quantity: line.quantity || "0",
          rate: line.rate,
        })),
    };
  }

  async function run(action: "save" | "confirm" | "cancel") {
    setBusy(action);
    setError(null);
    try {
      let next = saved;
      if (action === "cancel" && saved) {
        next = await cancelPurchase(saved.id);
      } else {
        next = await savePurchase(saved?.status === "draft" ? saved.id : null, payload());
        if (action === "confirm") {
          next = await confirmPurchase(next.id);
        }
      }
      setSaved(next);
      await queryClient.invalidateQueries({ queryKey: ["billing", "purchases"] });
      await queryClient.invalidateQueries({ queryKey: ["inventory", "products"] });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not update the purchase.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid w-full gap-5">
      <div>
        <Link href="/purchases" className="text-sm font-medium">
          Purchases
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {saved?.number ?? "New purchase"}
        </h1>
        {saved ? <p className="text-sm capitalize text-muted-foreground">{saved.status}</p> : null}
      </div>
      <section className={cardClass}>
        <h2 className="text-base font-semibold">Supplier</h2>
        {issued ? (
          <p className="text-sm">
            {saved?.supplier_name}
            {saved?.supplier_phone ? ` · ${saved.supplier_phone}` : ""}
            {saved?.supplier_state ? ` · ${saved.supplier_state}` : ""}
          </p>
        ) : (
          <>
            <Popover
              open={query.trim().length > 0}
              onOpenChange={(open) => {
                if (!open) {
                  setQuery("");
                }
              }}
            >
              <PopoverAnchor asChild>
                <SearchInput
                  value={query}
                  loading={supplierSearch.isFetching && !supplierSearch.isFetchingNextPage}
                  onChange={(event) => setQuery(event.target.value)}
                  onClear={() => setQuery("")}
                  placeholder="Name, phone, or GSTIN"
                  aria-label="Search suppliers"
                  className="max-w-md"
                />
              </PopoverAnchor>
              <PopoverContent
                align="start"
                className="w-[var(--radix-popover-trigger-width)] p-1"
                onOpenAutoFocus={(event) => event.preventDefault()}
              >
                {supplierSearch.isFetching &&
                !supplierSearch.isFetchingNextPage &&
                supplierMatches.length === 0 ? (
                  <p className="flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground">
                    <Spinner />
                    Searching
                  </p>
                ) : null}
                {supplierMatches.length === 0 &&
                !supplierSearch.isFetching &&
                query.trim().length > 0 ? (
                  <p className="px-2 py-1.5 text-sm text-muted-foreground">
                    No suppliers match that search.
                  </p>
                ) : null}
                <div className="max-h-64 overflow-y-auto" onScroll={supplierScroll}>
                  {supplierMatches.map((supplier) => (
                    <button
                      key={supplier.id}
                      type="button"
                      className="w-full rounded-none px-2 py-1.5 text-left text-sm hover:bg-muted"
                      onClick={() => {
                        setPicked(supplier);
                        setQuery("");
                      }}
                    >
                      {supplier.name}
                      {supplier.phone ? ` · ${supplier.phone}` : ""}
                    </button>
                  ))}
                  <PopoverSearchFooter
                    hasMore={supplierSearch.hasNextPage ?? false}
                    loadingMore={supplierSearch.isFetchingNextPage}
                  />
                </div>
              </PopoverContent>
            </Popover>
            {picked ? <p className="text-sm font-medium">{picked.name}</p> : null}
          </>
        )}
      </section>
      <section className={cardClass}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Items</h2>
          {issued ? null : (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setLines((current) => [
                  ...current,
                  { key: crypto.randomUUID(), productId: "", name: "", quantity: "1", rate: "" },
                ])
              }
            >
              Add line
            </Button>
          )}
        </div>
        {lines.map((line) => (
          <div key={line.key} className="grid grid-cols-[minmax(0,1fr)_6rem_6rem_2rem] gap-2">
            {issued ? (
              <p className="text-sm">{line.name}</p>
            ) : (
              <select
                aria-label="Product"
                className={selectClass}
                value={line.productId}
                onChange={(event) =>
                  setLines((current) =>
                    current.map((item) =>
                      item.key === line.key
                        ? {
                            ...item,
                            productId: event.target.value,
                            name: catalog.find((product) => product.id === event.target.value)?.name ?? "",
                          }
                        : item,
                    ),
                  )
                }
              >
                <option value="">Choose a product</option>
                {catalog.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            )}
            <Input
              aria-label="Quantity"
              value={line.quantity}
              disabled={issued}
              onChange={(event) =>
                setLines((current) =>
                  current.map((item) =>
                    item.key === line.key ? { ...item, quantity: event.target.value } : item,
                  ),
                )
              }
            />
            <Input
              aria-label="Rate"
              value={line.rate}
              disabled={issued}
              onChange={(event) =>
                setLines((current) =>
                  current.map((item) =>
                    item.key === line.key ? { ...item, rate: event.target.value } : item,
                  ),
                )
              }
            />
            {issued ? null : (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove line"
                onClick={() =>
                  setLines((current) =>
                    current.length > 1 ? current.filter((item) => item.key !== line.key) : current,
                  )
                }
              >
                <X />
              </Button>
            )}
          </div>
        ))}
        {saved ? <p className="text-sm">Total {formatDecimal(saved.subtotal, 2)}</p> : null}
      </section>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {issued ? (
        saved?.status === "confirmed" ? (
          <Button type="button" variant="outline" loading={busy === "cancel"} onClick={() => void run("cancel")}>
            Cancel purchase
          </Button>
        ) : null
      ) : (
        <div className="flex gap-2">
          <Button type="button" variant="outline" loading={busy === "save"} onClick={() => void run("save")}>
            Save draft
          </Button>
          <Button type="button" loading={busy === "confirm"} onClick={() => void run("confirm")}>
            Confirm purchase
          </Button>
        </div>
      )}
    </div>
  );
}
