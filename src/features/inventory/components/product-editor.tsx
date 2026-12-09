"use client";

import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { FormSkeleton } from "@/components/ui/skeleton";
import { useProduct } from "@/features/inventory/api/inventory.queries";
import { ProductForm } from "@/features/inventory/components/product-form";
import { StockCount } from "@/features/inventory/components/stock-count";

export function ProductEditor({ productId }: { productId: string }) {
  const product = useProduct(productId);

  if (product.isPending) {
    return <FormSkeleton fields={8} label="Loading product" />;
  }

  if (product.isError || !product.data) {
    const message = product.error instanceof Error ? product.error.message : "Try again.";
    return (
      <div className="rounded-none border border-destructive/30 bg-card px-4 py-6 shadow-sm">
        <p className="text-sm font-medium">Could not load this product</p>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        <Link href="/inventory" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
          Back
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <ProductForm product={product.data} />
      {product.data.track_inventory ? <StockCount productId={product.data.id} /> : null}
    </div>
  );
}
