"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addSupplier, updateSupplier } from "@/features/billing/api/billing.api";
import type { Supplier } from "@/features/billing/schemas/billing";
import { ApiError } from "@/lib/api-client/client";

const fieldClass = "grid gap-1.5 text-sm";

type SupplierFormProps = {
  supplier?: Supplier;
};

export function SupplierForm({ supplier }: SupplierFormProps = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const editing = supplier !== undefined;

  const save = useMutation({
    mutationFn: (body: Omit<Supplier, "id">) =>
      editing ? updateSupplier(supplier.id, body) : addSupplier(body),
    onSuccess: async (saved: Supplier) => {
      await queryClient.invalidateQueries({ queryKey: ["billing", "suppliers"] });
      if (editing) {
        await queryClient.invalidateQueries({ queryKey: ["billing", "suppliers", saved.id] });
      }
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
    <div className="grid w-full gap-5">
      <Link href="/suppliers" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium">
        <ArrowLeft className="size-4" />
        Suppliers
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {editing ? "Edit supplier" : "Add supplier"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {editing
            ? "Changes apply to new purchases. Confirmed purchases keep the details copied at confirmation."
            : "Name is required. Phone, state, and address help when you search on a purchase."}
        </p>
      </div>
      <form
        onSubmit={onSubmit}
        className="grid gap-4 rounded-none border border-border bg-card p-6 shadow-md"
      >
        <label className={fieldClass}>
          Name
          <Input name="name" required defaultValue={supplier?.name ?? ""} key={supplier?.id ?? "new"} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={fieldClass}>
            Phone
            <Input name="phone" defaultValue={supplier?.phone ?? ""} />
          </label>
          <label className={fieldClass}>
            State
            <Input name="state" defaultValue={supplier?.state ?? ""} />
          </label>
        </div>
        <label className={fieldClass}>
          Address
          <Input name="address" defaultValue={supplier?.address ?? ""} />
        </label>
        <label className={fieldClass}>
          GSTIN
          <Input name="gstin" maxLength={15} defaultValue={supplier?.gstin ?? ""} />
        </label>
        {save.error instanceof ApiError ? (
          <p className="text-sm text-destructive">{save.error.message}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={save.isPending}>
            {editing ? "Save changes" : "Save supplier"}
          </Button>
        </div>
      </form>
    </div>
  );
}