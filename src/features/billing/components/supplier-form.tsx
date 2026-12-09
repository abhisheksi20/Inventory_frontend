"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addSupplier } from "@/features/billing/api/billing.api";
import { ApiError } from "@/lib/api-client/client";

const fieldClass = "grid gap-1.5 text-sm";

export function SupplierForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: addSupplier,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["billing", "suppliers"] });
      router.push("/suppliers");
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
      <Link href="/suppliers" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium">
        <ArrowLeft className="size-4" />
        Suppliers
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Add supplier</h1>
      <form onSubmit={onSubmit} className="grid gap-4 rounded-none border border-border bg-card p-6 shadow-md">
        <label className={fieldClass}>
          Name
          <Input name="name" required />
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
            Save supplier
          </Button>
        </div>
      </form>
    </div>
  );
}
