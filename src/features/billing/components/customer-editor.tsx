"use client";

import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { FormSkeleton } from "@/components/ui/skeleton";
import { useCustomer } from "@/features/billing/api/billing.queries";
import { CustomerForm } from "@/features/billing/components/customer-form";
import { cn } from "cn";

export function CustomerEditor({ customerId }: { customerId: string }) {
  const customer = useCustomer(customerId);

  if (customer.isPending) {
    return <FormSkeleton fields={5} label="Loading customer" />;
  }

  if (customer.isError || !customer.data) {
    const message = customer.error instanceof Error ? customer.error.message : "Try again.";
    return (
      <div className="rounded-none border border-destructive/30 bg-card px-4 py-6 shadow-sm">
        <p className="text-sm font-medium">Could not load this customer</p>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        <Link href="/customers" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
          Back to customers
        </Link>
      </div>
    );
  }

  return <CustomerForm customer={customer.data} />;
}