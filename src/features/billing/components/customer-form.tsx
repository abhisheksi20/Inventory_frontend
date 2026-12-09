"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSkeleton } from "@/components/ui/skeleton";
import { addCustomer } from "@/features/billing/api/billing.api";
import type { Customer } from "@/features/billing/schemas/billing";
import { returnToWithCustomer, safeReturnTo } from "@/features/billing/utils/return-to";
import { ApiError } from "@/lib/api-client/client";

const fieldClass = "grid gap-1.5 text-sm";

export function CustomerForm() {
  return (
    <Suspense fallback={<FormSkeleton label="Loading customer form" />}>
      <CustomerFormInner />
    </Suspense>
  );
}

function CustomerFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const defaultName = searchParams.get("name") ?? "";
  const backHref = returnTo ?? "/customers";
  const backLabel = returnTo?.startsWith("/bills") ? "Back to bill" : "Customers";

  const save = useMutation({
    mutationFn: addCustomer,
    onSuccess: async (customer: Customer) => {
      await queryClient.invalidateQueries({ queryKey: ["billing", "customers"] });
      if (returnTo) {
        router.push(returnToWithCustomer(returnTo, customer.id));
        return;
      }
      router.push("/customers");
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      address: String(form.get("address") ?? ""),
      state: String(form.get("state") ?? ""),
      gstin: String(form.get("gstin") ?? ""),
    });
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-5">
      <Link href={backHref} className="inline-flex w-fit items-center gap-1.5 text-sm font-medium">
        <ArrowLeft className="size-4" />
        {backLabel}
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add customer</h1>
        <p className="text-sm text-muted-foreground">
          Name is required. Phone, state, and address help when you search on a bill.
        </p>
      </div>
      <form
        onSubmit={onSubmit}
        className="grid gap-4 rounded-none border border-border bg-card p-6 shadow-md"
      >
        <label className={fieldClass}>
          Name
          <Input name="name" required defaultValue={defaultName} key={defaultName || "empty-name"} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={fieldClass}>
            Phone
            <Input name="phone" />
          </label>
          <label className={fieldClass}>
            State
            <Input name="state" />
          </label>
        </div>
        <label className={fieldClass}>
          Address
          <Input name="address" />
        </label>
        <label className={fieldClass}>
          GSTIN
          <Input name="gstin" maxLength={15} />
        </label>
        {save.error instanceof ApiError ? (
          <p className="text-sm text-destructive">{save.error.message}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={save.isPending}>
            Save customer
          </Button>
        </div>
      </form>
    </div>
  );
}