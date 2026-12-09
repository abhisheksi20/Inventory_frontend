"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { DragEvent, FormEvent, useState } from "react";
import { FileImage, ScanLine } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { confirmDocument, readDocument } from "@/features/inventory/api/inventory.api";
import type { DocumentDraft } from "@/features/inventory/schemas/product";
import { ApiError } from "@/lib/api-client/client";

type ReviewRow = {
  included: boolean;
  action: "create" | "add_stock";
  name: string;
  sku: string;
  productId: string | null;
  matchName: string | null;
  quantity: string;
  purchasePrice: string;
  sellingPrice: string;
};

const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export function DocumentCapture() {
  const router = useRouter();
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) {
      return;
    }
    if (file.type !== "" && !allowedTypes.includes(file.type)) {
      setError("Upload a JPEG, PNG, WebP photo, or a PDF.");
      return;
    }
    setReading(true);
    setError(null);
    try {
      const draft = await readDocument(file);
      setRows(draft.rows.map(toReviewRow));
    } catch (caught) {
      setRows([]);
      setError(caught instanceof ApiError ? caught.message : "The document could not be read.");
    } finally {
      setReading(false);
    }
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragOver(false);
    void onFile(event.dataTransfer.files[0]);
  }

  function update(index: number, patch: Partial<ReviewRow>) {
    setRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)),
    );
  }

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const chosen = rows.filter((row) => row.included);
    if (chosen.length === 0) {
      setError("Choose at least one row.");
      return;
    }
    if (chosen.some((row) => row.action === "create" && row.sku.trim() === "")) {
      setError("A new product needs a code.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await confirmDocument(
        rows.map((row) => ({
          action: row.included ? row.action : "skip",
          name: row.name.trim(),
          sku: row.sku.trim(),
          product_id: row.action === "add_stock" ? row.productId : null,
          quantity: row.quantity.trim() || "0",
          purchase_price: row.purchasePrice.trim() || "0",
          selling_price: row.sellingPrice.trim() || "0",
        })),
      );
      router.push("/inventory");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The rows could not be saved.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSave} className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <div>
        <Link href="/inventory" className="text-sm text-muted-foreground">
          Back
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Read a bill or register</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Upload a photo of a purchase bill or stock register, or a PDF whose text can be
          selected. Check every row. A name already in inventory adds stock. A new name creates
          a product.
        </p>
      </div>

      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={
          dragOver
            ? "flex cursor-pointer flex-col items-center gap-2 rounded-none border border-dashed border-foreground bg-secondary px-4 py-8 text-center"
            : "flex cursor-pointer flex-col items-center gap-2 rounded-none border border-dashed border-border bg-card px-4 py-8 text-center"
        }
      >
        <span className="flex size-10 items-center justify-center rounded-none border border-border bg-background">
          {reading ? <Spinner /> : <FileImage className="size-5" />}
        </span>
        <span className="text-sm font-medium">
          {reading ? "Reading the document" : "Drop a photo or PDF here"}
        </span>
        <span className="text-xs text-muted-foreground">
          or click to browse. JPEG, PNG, WebP, or PDF, up to 5 MB.
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="sr-only"
          disabled={reading || saving}
          onChange={(event) => {
            void onFile(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
      </label>

      {rows.length > 0 ? (
        <div className="flex flex-col gap-3">
          {rows.map((row, index) => (
            <article key={`${row.name}-${index}`} className="rounded-none border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={row.included}
                    onChange={(event) => update(index, { included: event.target.checked })}
                  />
                  Include
                </label>
                {row.productId ? (
                  <select
                    aria-label={`Action for ${row.name}`}
                    value={row.action}
                    onChange={(event) =>
                      update(index, { action: event.target.value as ReviewRow["action"] })
                    }
                    className="h-8 rounded-none border border-input bg-background px-2 text-sm"
                  >
                    <option value="add_stock">Add stock to {row.matchName}</option>
                    <option value="create">Save as a new product</option>
                  </select>
                ) : (
                  <span className="text-sm text-muted-foreground">New product</span>
                )}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <label className="grid gap-1 text-sm">
                  Name
                  <Input
                    value={row.name}
                    onChange={(event) => update(index, { name: event.target.value })}
                    aria-label={`Name ${index + 1}`}
                  />
                </label>
                {row.action === "create" ? (
                  <label className="grid gap-1 text-sm">
                    Code
                    <Input
                      value={row.sku}
                      onChange={(event) => update(index, { sku: event.target.value })}
                      aria-label={`Code ${index + 1}`}
                    />
                  </label>
                ) : null}
                <label className="grid gap-1 text-sm">
                  Quantity
                  <Input
                    value={row.quantity}
                    onChange={(event) => update(index, { quantity: event.target.value })}
                    inputMode="decimal"
                    aria-label={`Quantity ${index + 1}`}
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Purchase price
                  <Input
                    value={row.purchasePrice}
                    onChange={(event) => update(index, { purchasePrice: event.target.value })}
                    inputMode="decimal"
                    aria-label={`Purchase price ${index + 1}`}
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Selling price
                  <Input
                    value={row.sellingPrice}
                    onChange={(event) => update(index, { sellingPrice: event.target.value })}
                    inputMode="decimal"
                    aria-label={`Selling price ${index + 1}`}
                  />
                </label>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {rows.length > 0 ? (
        <div className="flex gap-2">
          <Button type="submit" loading={saving} disabled={reading}>
            <ScanLine />
            Save rows
          </Button>
          <Link href="/inventory" className={buttonVariants({ variant: "outline" })}>
            Cancel
          </Link>
        </div>
      ) : null}
    </form>
  );
}

function toReviewRow(row: DocumentDraft["rows"][number]): ReviewRow {
  return {
    included: true,
    action: row.match ? "add_stock" : "create",
    name: row.name,
    sku: row.sku,
    productId: row.match?.id ?? null,
    matchName: row.match?.name ?? null,
    quantity: row.quantity,
    purchasePrice: row.purchase_price,
    sellingPrice: row.selling_price,
  };
}
