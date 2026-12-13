"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { FormSkeleton } from "@/components/ui/skeleton";
import { useSupplier } from "@/features/billing/api/billing.queries";
import { SupplierForm } from "@/features/billing/components/supplier-form";
import { cn } from "cn";

export function SupplierEditor({ supplierId }: { supplierId: string }) {
  const supplier = useSupplier(supplierId);

  if (supplier.isPending) {
    return <FormSkeleton fields={5} label="Loading supplier" />;
  }

  if (supplier.isError || !supplier.data) {
    const message = supplier.error instanceof Error ? supplier.error.message : "Try again.";
    return (
      <div className="rounded-none border border-destructive/30 bg-card px-4 py-6 shadow-sm">
        <p className="text-sm font-medium">Could not load this supplier</p>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        <Link href="/suppliers" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
          Back to suppliers
        </Link>
      </div>
    );
  }

  return <SupplierForm supplier={supplier.data} />;
}