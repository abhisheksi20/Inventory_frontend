"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSkeleton, Skeleton } from "@/components/ui/skeleton";
import { addGstRate, saveProfile } from "@/features/billing/api/billing.api";
import { useGstRates, useProfile } from "@/features/billing/api/billing.queries";
import { ApiError } from "@/lib/api-client/client";

const fieldClass = "grid gap-1.5 text-sm";

export function SettingsForm() {
  const profile = useProfile();
  const rates = useGstRates();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [percent, setPercent] = useState("");

  const save = useMutation({
    mutationFn: saveProfile,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["billing", "profile"] });
      await queryClient.invalidateQueries({ queryKey: ["billing", "gst-rates"] });
    },
  });
  const addRate = useMutation({
    mutationFn: addGstRate,
    onSuccess: async () => {
      setPercent("");
      await queryClient.invalidateQueries({ queryKey: ["billing", "gst-rates"] });
    },
  });

  function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    save.mutate({
      legal_name: String(form.get("legal_name") ?? ""),
      address: String(form.get("address") ?? ""),
      state: String(form.get("state") ?? ""),
      phone: String(form.get("phone") ?? ""),
      country_code: String(form.get("country_code") ?? "IN"),
      gstin: String(form.get("gstin") ?? ""),
      invoice_prefix: String(form.get("invoice_prefix") ?? "") || "INV",
      terms: String(form.get("terms") ?? ""),
    });
  }

  const message =
    error ??
    (save.error instanceof ApiError
      ? save.error.message
      : addRate.error instanceof ApiError
        ? addRate.error.message
        : null);

  const seller = profile.data;
  return (
    <div className="grid w-full gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configuration</h1>
        <p className="text-sm text-muted-foreground">
          Seller details are copied onto a bill when it is approved.
        </p>
      </div>
      {profile.isPending && !seller ? (
        <FormSkeleton fields={7} label="Loading configuration" />
      ) : (
      <form
        key={seller ? "saved" : "empty"}
        onSubmit={onSave}
        className="grid gap-4 rounded-none border border-border bg-card p-6 shadow-md"
      >
        <label className={fieldClass}>
          Legal name
          <Input name="legal_name" defaultValue={seller?.legal_name ?? ""} required />
        </label>
        <label className={fieldClass}>
          Address
          <textarea
            name="address"
            defaultValue={seller?.address ?? ""}
            className="min-h-20 rounded-none border border-input bg-card px-2 py-1.5 text-sm shadow-sm outline-none"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={fieldClass}>
            State
            <Input name="state" defaultValue={seller?.state ?? ""} required />
          </label>
          <label className={fieldClass}>
            Phone
            <Input name="phone" defaultValue={seller?.phone ?? ""} />
          </label>
          <label className={fieldClass}>
            Country
            <select
              name="country_code"
              className="h-8 w-full rounded-none border border-input bg-card px-2 text-sm"
              defaultValue={seller?.country_code ?? "IN"}
            >
              <option value="IN">India (IN)</option>
            </select>
          </label>
          <label className={fieldClass}>
            GSTIN
            <Input name="gstin" defaultValue={seller?.gstin ?? ""} maxLength={15} />
          </label>
          <label className={fieldClass}>
            Invoice prefix
            <Input name="invoice_prefix" defaultValue={seller?.invoice_prefix ?? "INV"} />
          </label>
        </div>
        <label className={fieldClass}>
          Terms
          <textarea
            name="terms"
            defaultValue={seller?.terms ?? ""}
            className="min-h-16 rounded-none border border-input bg-card px-2 py-1.5 text-sm shadow-sm outline-none"
          />
        </label>
        {message ? <p className="text-sm text-destructive">{message}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={save.isPending}>
            Save seller profile
          </Button>
        </div>
      </form>
      )}
      {rates.isPending && !rates.data ? (
        <div
          className="grid gap-3 rounded-none border border-border bg-card p-6 shadow-md"
          aria-busy="true"
          role="status"
          aria-label="Loading GST rates"
        >
          <span className="sr-only">Loading GST rates</span>
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-16" />
        </div>
      ) : (
      <form
        className="grid gap-3 rounded-none border border-border bg-card p-6 shadow-md"
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          addRate.mutate(percent.trim());
        }}
      >
        <h2 className="text-lg font-semibold">GST rates</h2>
        <p className="text-sm text-muted-foreground">
          Loaded from the database for your country when empty. Products and bills use these
          percents.
        </p>
        <ul className="grid gap-1 text-sm">
          {(rates.data?.data ?? []).map((rate) => (
            <li key={rate.id}>{rate.percent}%</li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Input
            aria-label="GST percent"
            inputMode="decimal"
            value={percent}
            onChange={(event) => setPercent(event.target.value)}
            placeholder="18"
          />
          <Button
            type="submit"
            variant="outline"
            loading={addRate.isPending}
            disabled={!percent.trim()}
          >
            Add rate
          </Button>
        </div>
      </form>
      )}
    </div>
  );
}
