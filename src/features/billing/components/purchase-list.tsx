"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/skeleton";
import { listPurchases } from "@/features/billing/api/billing.api";
import { formatDecimal } from "@/features/inventory/utils/decimal";

export function PurchaseList() {
  const purchases = useQuery({
    queryKey: ["billing", "purchases"],
    queryFn: listPurchases,
  });

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Purchases</h1>
          <p className="text-sm text-muted-foreground">
            Confirming a purchase adds stock once and can update the purchase price.
          </p>
        </div>
        <Link href="/purchases/new" className={buttonVariants()}>
          New purchase
        </Link>
      </div>
      {purchases.isPending ? <ListSkeleton label="Loading purchases" /> : null}
      <ul className="grid gap-2">
        {(purchases.data?.data ?? []).map((purchase) => (
          <li key={purchase.id}>
            <Link
              href={`/purchases/${purchase.id}`}
              className="flex items-center justify-between rounded-none border border-border bg-card px-4 py-3 text-sm"
            >
              <span>
                <span className="font-medium">{purchase.number ?? "Draft"}</span>
                <span className="text-muted-foreground">
                  {" "}
                  · {purchase.supplier_name || "No supplier"}
                </span>
              </span>
              <span>
                {purchase.status} · {formatDecimal(purchase.subtotal, 2)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
