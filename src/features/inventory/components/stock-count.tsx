"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { countStock } from "@/features/inventory/api/inventory.api";
import { formatDecimal } from "@/features/inventory/utils/decimal";
import { ApiError } from "@/lib/api-client/client";

export function StockCount({ productId }: { productId: string }) {
  const queryClient = useQueryClient();
  const [counted, setCounted] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onCount() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await countStock({ product_id: productId, counted, reason });
      setMessage(
        `Counted ${formatDecimal(result.counted, 2)}. Change ${formatDecimal(result.delta, 2)}.`,
      );
      setCounted("");
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["inventory", "products"] });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the count.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl gap-3 rounded-none border border-border bg-card p-5 shadow-md">
      <h2 className="text-base font-semibold">Stock count</h2>
      <p className="text-sm text-muted-foreground">
        Enter the quantity on the shelf. The difference is saved as an adjustment.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Counted quantity"
          inputMode="decimal"
          value={counted}
          onChange={(event) => setCounted(event.target.value)}
          className="w-32"
        />
        <Input
          aria-label="Count reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Damage, recount"
          className="w-56"
        />
        <Button type="button" loading={busy} disabled={!counted.trim()} onClick={() => void onCount()}>
          Save count
        </Button>
      </div>
      {message ? <p className="text-sm">{message}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </section>
  );
}
