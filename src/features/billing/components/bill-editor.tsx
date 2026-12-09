"use client";

import { useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useDeferredValue, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { CardsSkeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { approveBill, cancelBill, addPayment, downloadBillPdf, getBill, issueCreditNote, saveBill } from "@/features/billing/api/billing.api";
import {
  useBill,
  useBillPreview,
  useCustomers,
  useCustomerSearch,
  useProfile,
} from "@/features/billing/api/billing.queries";
import {
  BillTotalsBreakdown,
  billPreviewFromBill,
  emptyBillPreview,
} from "@/features/billing/components/bill-totals-breakdown";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import type { Bill, Customer } from "@/features/billing/schemas/billing";
import { useProductList } from "@/features/inventory/api/inventory.queries";
import type { Product } from "@/features/inventory/schemas/product";
import { formatDecimal } from "@/features/inventory/utils/decimal";
import { cn } from "cn";
import { ApiError } from "@/lib/api-client/client";

const selectClass =
  "h-8 rounded-none border border-input bg-card px-2 text-sm shadow-sm outline-none";
const cardClass = "grid gap-3 rounded-none border border-border bg-white p-5 shadow-md";
const sectionHeadingClass = "text-base font-semibold text-brand-blue";
const billItemRowGrid =
  "grid min-w-[40rem] grid-cols-[2.5rem_minmax(0,1fr)_5.5rem_6.5rem_2.5rem] items-center gap-3";
const billItemCheckboxClass =
  "size-4 shrink-0 rounded-none border border-foreground/25 bg-card accent-foreground";
const billItemCardClass = "rounded-none border border-foreground/15 bg-card";
const billItemActionBarClass =
  "flex min-h-10 w-full flex-wrap items-center justify-between gap-3 px-1";

type DraftLine = {
  key: string;
  productId: string;
  name: string;
  sku: string;
  hsnCode: string;
  quantity: string;
  rate: string;
  gstPercent: string;
};

export function BillEditor({ billId }: { billId?: string }) {
  if (!billId) {
    return (
      <Suspense fallback={<CardsSkeleton label="Loading bill" />}>
        <BillDraft bill={null} />
      </Suspense>
    );
  }
  return <ExistingBill billId={billId} />;
}

function ExistingBill({ billId }: { billId: string }) {
  const bill = useBill(billId);
  if (bill.isPending) {
    return <CardsSkeleton label="Loading bill" />;
  }
  if (!bill.data) {
    return <p className="text-sm text-destructive">This bill could not be loaded.</p>;
  }
  return (
    <Suspense fallback={<CardsSkeleton label="Loading bill" />}>
      <BillDraft bill={bill.data} />
    </Suspense>
  );
}

function BillDraft({ bill }: { bill: Bill | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const profile = useProfile();
  const customers = useCustomers();
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<Customer | null>(customerFromBill(bill));
  const [customerQuery, setCustomerQuery] = useState("");
  const deferredQuery = useDeferredValue(customerQuery);
  const customerSearch = useCustomerSearch(deferredQuery);
  const [productQuery, setProductQuery] = useState("");
  const deferredProductQuery = useDeferredValue(productQuery);
  const productSearch = useProductList(
    {
      page: 1,
      page_size: 20,
      status: "active",
      sort_by: "name",
      sort_order: "asc",
      search: deferredProductQuery.trim() || undefined,
    },
    { enabled: deferredProductQuery.trim().length > 0 },
  );
  const [pickedProductIds, setPickedProductIds] = useState<Set<string>>(() => new Set());
  const [selectedLineKeys, setSelectedLineKeys] = useState<Set<string>>(() => new Set());
  const [lines, setLines] = useState<DraftLine[]>(() => linesFromBill(bill));
  const [saved, setSaved] = useState<Bill | null>(bill);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "save" | "approve" | "cancel" | "pdf">(null);
  const [saveDraftForCustomerOpen, setSaveDraftForCustomerOpen] = useState(false);
  const issued = saved !== null && saved.status !== "draft";
  const productMatches = productSearch.data?.data ?? [];
  const productSearchLoading =
    productSearch.isFetching &&
    deferredProductQuery.trim() === productQuery.trim() &&
    productQuery.trim().length > 0;
  const customerIdFromUrl = searchParams.get("customerId");

  useEffect(() => {
    if (!customerIdFromUrl || picked?.id === customerIdFromUrl) {
      return;
    }
    const match = customers.data?.data.find((customer) => customer.id === customerIdFromUrl);
    if (match) {
      setPicked(match);
      setCustomerQuery("");
    }
  }, [customerIdFromUrl, customers.data, picked?.id]);

  function billReturnPath() {
    if (saved?.id) {
      return `/bills/${saved.id}`;
    }
    return "/bills/new";
  }

  function customerCreatePath(billPath: string) {
    const params = new URLSearchParams();
    params.set("returnTo", billPath);
    const name = customerQuery.trim();
    if (name) {
      params.set("name", name);
    }
    return `/customers/new?${params.toString()}`;
  }

  function goToAddCustomer() {
    const url = customerCreatePath(billReturnPath());
    if (hasBillItemDraft(lines)) {
      setSaveDraftForCustomerOpen(true);
      return;
    }
    setCustomerQuery("");
    router.push(url);
  }

  async function onConfirmSaveDraftForCustomer() {
    setBusy("save");
    setError(null);
    try {
      const next = await persist();
      const url = customerCreatePath(`/bills/${next.id}`);
      setSaveDraftForCustomerOpen(false);
      setCustomerQuery("");
      router.push(url);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the bill.");
    } finally {
      setBusy(null);
    }
  }

  function updateLine(key: string, patch: Partial<DraftLine>) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  function removeLine(key: string) {
    setLines((current) => current.filter((line) => line.key !== key));
    setSelectedLineKeys((current) => {
      const next = new Set(current);
      next.delete(key);
      return next;
    });
  }

  function removeSelectedLines() {
    setLines((current) => current.filter((line) => !selectedLineKeys.has(line.key)));
    setSelectedLineKeys(new Set());
  }

  function toggleProductPick(productId: string) {
    setPickedProductIds((current) => {
      const next = new Set(current);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  }

  function clearProductPick() {
    setPickedProductIds(new Set());
  }

  function addPickedProductsToBill() {
    const selected = productMatches.filter((product) => pickedProductIds.has(product.id));
    if (selected.length === 0) {
      return;
    }
    addProductsToLines(selected);
    setPickedProductIds(new Set());
    setProductQuery("");
  }

  function addProductsToLines(products: Product[]) {
    setLines((current) => {
      let next = [...current];
      for (const product of products) {
        const existing = next.find((line) => line.productId === product.id);
        if (existing) {
          const quantity = Number(existing.quantity);
          const bumped = Number.isFinite(quantity) ? quantity + 1 : 1;
          next = next.map((line) =>
            line.key === existing.key ? { ...line, quantity: String(bumped) } : line,
          );
        } else {
          next.push(lineFromProduct(product));
        }
      }
      return next;
    });
  }

  function toggleLinePick(lineKey: string) {
    setSelectedLineKeys((current) => {
      const next = new Set(current);
      if (next.has(lineKey)) {
        next.delete(lineKey);
      } else {
        next.add(lineKey);
      }
      return next;
    });
  }

  function toggleAllLines(checked: boolean) {
    if (!checked) {
      setSelectedLineKeys(new Set());
      return;
    }
    setSelectedLineKeys(new Set(lines.map((line) => line.key)));
  }

  const allLinesSelected = lines.length > 0 && selectedLineKeys.size === lines.length;

  const draftPayload = useMemo(
    () => ({
      customer_id: picked?.id ?? null,
      lines: lines
        .filter((line) => line.productId)
        .map((line) => ({
          product_id: line.productId,
          quantity: line.quantity || "0",
          rate: line.rate,
          gst_percent: line.gstPercent,
        })),
    }),
    [picked?.id, lines],
  );
  const debouncedDraftPayload = useDebouncedValue(draftPayload, 400);
  const previewEnabled = debouncedDraftPayload.lines.length > 0;
  const billPreview = useBillPreview(debouncedDraftPayload, previewEnabled);

  function payload() {
    return draftPayload;
  }

  async function persist() {
    const next = await saveBill(saved?.status === "draft" ? saved.id : null, payload());
    setSaved(next);
    await queryClient.invalidateQueries({ queryKey: ["billing", "bills"] });
    return next;
  }

  async function onSave() {
    setBusy("save");
    setError(null);
    try {
      await persist();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save the bill.");
    } finally {
      setBusy(null);
    }
  }

  async function onApprove() {
    setBusy("approve");
    setError(null);
    try {
      const draft = await persist();
      const approved = await approveBill(draft.id);
      setSaved(approved);
      await queryClient.invalidateQueries({ queryKey: ["billing", "bills"] });
      await queryClient.invalidateQueries({ queryKey: ["inventory", "products"] });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not approve the bill.");
    } finally {
      setBusy(null);
    }
  }

  async function onDownload() {
    if (!saved?.number) {
      return;
    }
    setBusy("pdf");
    setError(null);
    try {
      const file = await downloadBillPdf(saved.id);
      const url = URL.createObjectURL(file.blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.filename ?? `${saved.number}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not download the invoice.");
    } finally {
      setBusy(null);
    }
  }

  async function onCancel() {
    if (!saved) {
      return;
    }
    setBusy("cancel");
    setError(null);
    try {
      const cancelled = await cancelBill(saved.id);
      setSaved(cancelled);
      await queryClient.invalidateQueries({ queryKey: ["billing", "bills"] });
      await queryClient.invalidateQueries({ queryKey: ["inventory", "products"] });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not cancel the bill.");
    } finally {
      setBusy(null);
    }
  }

  if (issued && saved) {
    return (
      <div className="mx-auto grid w-full max-w-4xl gap-4">
        <div className="flex items-center justify-between print:hidden">
          <Link href="/bills" className="text-sm font-medium">
            Bills
          </Link>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              loading={busy === "pdf"}
              disabled={busy !== null}
              onClick={() => void onDownload()}
            >
              Download PDF
            </Button>
            {saved.status === "confirmed" ? (
              <Button
                type="button"
                variant="outline"
                loading={busy === "cancel"}
                disabled={busy !== null}
                onClick={onCancel}
              >
                Cancel bill
              </Button>
            ) : null}
          </div>
        </div>
        {error ? <p className="text-sm text-destructive print:hidden">{error}</p> : null}
        <BillSheet bill={saved} />
        {saved.status === "confirmed" ? (
          <div className="grid gap-4 print:hidden">
            <PaymentCard bill={saved} onSaved={setSaved} />
            <CreditCard bill={saved} onSaved={setSaved} />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-5">
      <div>
        <Link href="/bills" className="text-sm font-medium">
          Bills
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {saved ? "Draft bill" : "New bill"}
        </h1>
        {profile.data && !profile.data.legal_name ? (
          <p className="text-sm text-muted-foreground">
            Save the seller name and state in Configuration before approving.
          </p>
        ) : null}
      </div>
      <section className={cardClass}>
        <h2 className={sectionHeadingClass}>Customer</h2>
        <Popover
          open={customerQuery.trim().length > 0}
          onOpenChange={(open) => {
            if (!open) {
              setCustomerQuery("");
            }
          }}
        >
          <PopoverAnchor asChild>
            <SearchInput
              value={customerQuery}
              loading={customerSearch.isFetching}
              onChange={(event) => setCustomerQuery(event.target.value)}
              onClear={() => setCustomerQuery("")}
              placeholder="Name, phone, state, or GSTIN"
              aria-label="Search customers"
              className="max-w-md"
            />
          </PopoverAnchor>
          <PopoverContent
            align="start"
            className="w-[var(--radix-popover-trigger-width)] p-1"
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <CustomerResults
              query={customerQuery.trim()}
              matches={customerSearch.data?.data ?? []}
              searching={customerSearch.isFetching}
              onSelect={(customer) => {
                setPicked(customer);
                setCustomerQuery("");
              }}
              onAddCustomer={goToAddCustomer}
            />
          </PopoverContent>
        </Popover>
        {!picked ? (
          <Button type="button" variant="outline" onClick={goToAddCustomer}>
            Add customer
          </Button>
        ) : null}
        {picked ? <SelectedCustomer customer={picked} /> : null}
      </section>
      <ConfirmDialog
        open={saveDraftForCustomerOpen}
        title="Save bill draft?"
        description="You have line items on this bill. Save a draft first so your work is kept, then you can create the customer and come back to this bill."
        confirmLabel="Save draft and continue"
        cancelLabel="Stay on bill"
        loading={busy === "save"}
        onConfirm={() => void onConfirmSaveDraftForCustomer()}
        onCancel={() => setSaveDraftForCustomerOpen(false)}
      />
      <section className={cardClass}>
        <h2 className={sectionHeadingClass}>Items</h2>
        <Popover
          open={productQuery.trim().length > 0}
          onOpenChange={(open) => {
            if (!open) {
              setProductQuery("");
              clearProductPick();
            }
          }}
        >
          <PopoverAnchor asChild>
            <SearchInput
              value={productQuery}
              loading={productSearchLoading}
              onChange={(event) => setProductQuery(event.target.value)}
              onClear={() => {
                setProductQuery("");
                clearProductPick();
              }}
              placeholder="Search products by name, SKU, or barcode"
              aria-label="Search products"
              className="max-w-md"
            />
          </PopoverAnchor>
          <PopoverContent
            align="start"
            className="w-[var(--radix-popover-trigger-width)] p-0"
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <ProductSearchResults
              query={productQuery.trim()}
              matches={productMatches}
              searching={productSearch.isFetching}
              pickedIds={pickedProductIds}
              onTogglePick={toggleProductPick}
              onAdd={() => addPickedProductsToBill()}
              onClearPick={clearProductPick}
            />
          </PopoverContent>
        </Popover>

        {lines.length === 0 ? (
          <p className="rounded-none border border-dashed border-foreground/15 px-4 py-8 text-center text-sm text-muted-foreground">
            Search for products above, tick one or more results, then use{" "}
            <span className="font-medium text-foreground">Add to bill</span>.
          </p>
        ) : (
          <div className="grid gap-2 overflow-x-auto">
            <div className={billItemActionBarClass} aria-live="polite">
              <div
                className={cn(
                  "flex w-full flex-wrap items-center justify-between gap-3 transition-opacity duration-150",
                  selectedLineKeys.size === 0 && "pointer-events-none opacity-0",
                )}
                aria-hidden={selectedLineKeys.size === 0}
              >
                <p className="text-sm font-medium">
                  {selectedLineKeys.size} item{selectedLineKeys.size === 1 ? "" : "s"} selected
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    onClick={() => setSelectedLineKeys(new Set())}
                  >
                    Deselect all
                  </button>
                  <Button type="button" variant="outline" size="sm" onClick={removeSelectedLines}>
                    Remove from bill
                  </Button>
                </div>
              </div>
            </div>
            <div
              className={cn(
                billItemRowGrid,
                "px-3 py-1 text-xs font-medium text-muted-foreground",
              )}
            >
              <label className="flex items-center justify-center">
                <input
                  type="checkbox"
                  className={billItemCheckboxClass}
                  checked={allLinesSelected}
                  aria-label="Select all items"
                  onChange={(event) => toggleAllLines(event.target.checked)}
                />
              </label>
              <span>Product</span>
              <span>Quantity</span>
              <span>Rate</span>
              <span className="sr-only">Remove</span>
            </div>
            {lines.map((line) => {
              const selected = selectedLineKeys.has(line.key);
              return (
                <div
                  key={line.key}
                  className={cn(
                    billItemRowGrid,
                    billItemCardClass,
                    "px-3 py-2.5",
                    selected && "border-foreground/35 bg-secondary/30",
                  )}
                >
                  <label className="flex h-full items-center justify-center self-center">
                    <input
                      type="checkbox"
                      className={billItemCheckboxClass}
                      checked={selected}
                      aria-label={`Select ${line.name}`}
                      onChange={() => toggleLinePick(line.key)}
                    />
                  </label>
                  <div className="min-w-0 text-sm leading-snug">
                    <p className="font-medium">
                      {line.name}
                      {line.sku ? (
                        <span className="font-normal text-muted-foreground"> · {line.sku}</span>
                      ) : null}
                    </p>
                    {line.hsnCode ? (
                      <p className="text-xs text-muted-foreground">HSN {line.hsnCode}</p>
                    ) : null}
                  </div>
                  <Input
                    aria-label={`Quantity for ${line.name}`}
                    inputMode="decimal"
                    className="h-9"
                    value={line.quantity}
                    onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                  />
                  <Input
                    aria-label={`Rate for ${line.name}`}
                    inputMode="decimal"
                    className="h-9"
                    value={line.rate}
                    onChange={(event) => updateLine(line.key, { rate: event.target.value })}
                  />
                  <div className="flex items-center justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${line.name}`}
                      onClick={() => removeLine(line.key)}
                    >
                      <X />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      <section className={cardClass}>
        <h2 className={sectionHeadingClass}>Totals</h2>
        <BillTotalsBreakdown
          {...(billPreview.data ?? emptyBillPreview)}
          loading={billPreview.isFetching && previewEnabled}
          error={
            billPreview.isError && billPreview.error instanceof ApiError
              ? billPreview.error.message
              : null
          }
        />
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            loading={busy === "save"}
            disabled={busy !== null}
            onClick={onSave}
          >
            Save draft
          </Button>
          <Button type="button" loading={busy === "approve"} disabled={busy !== null} onClick={onApprove}>
            Approve bill
          </Button>
        </div>
      </section>
    </div>
  );
}

function BillSheet({ bill }: { bill: Bill }) {
  return (
    <div className="grid gap-4">
      <section className={cardClass}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className={sectionHeadingClass}>Tax invoice</h2>
            <p className="text-sm">{bill.seller_name}</p>
            <p className="text-sm text-muted-foreground">{bill.seller_address}</p>
            <p className="text-sm text-muted-foreground">
              {bill.seller_state}
              {bill.seller_phone ? ` · ${bill.seller_phone}` : ""}
              {bill.seller_gstin ? ` · GSTIN ${bill.seller_gstin}` : ""}
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="font-medium">{bill.number}</p>
            <p className="capitalize text-muted-foreground">{bill.status}</p>
          </div>
        </div>
      </section>
      <section className={cardClass}>
        <h2 className={sectionHeadingClass}>Customer</h2>
        <p className="text-sm">{bill.customer_name}</p>
        <p className="text-sm text-muted-foreground">{bill.customer_address}</p>
        <p className="text-sm text-muted-foreground">
          {bill.customer_state}
          {bill.customer_phone ? ` · ${bill.customer_phone}` : ""}
          {bill.customer_gstin ? ` · GSTIN ${bill.customer_gstin}` : ""}
        </p>
      </section>
      <section className={cardClass}>
        <h2 className={sectionHeadingClass}>Items</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-1 font-medium">Item</th>
                <th className="py-1 font-medium">Qty</th>
                <th className="py-1 font-medium">Rate</th>
                <th className="py-1 font-medium">Tax</th>
                <th className="py-1 font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {bill.lines.map((line) => (
                <tr key={line.id} className="border-b border-border last:border-0">
                  <td className="py-1.5">
                    {line.name}
                    <span className="block text-xs text-muted-foreground">
                      {line.sku}
                      {line.hsn_code ? ` · HSN ${line.hsn_code}` : ""}
                    </span>
                  </td>
                  <td className="py-1.5">{formatDecimal(line.quantity, 2)}</td>
                  <td className="py-1.5">{formatDecimal(line.rate, 2)}</td>
                  <td className="py-1.5">
                    {line.igst !== "0.0000" && line.igst !== "0"
                      ? `IGST ${formatDecimal(line.igst, 2)}`
                      : `CGST ${formatDecimal(line.cgst, 2)} · SGST ${formatDecimal(line.sgst, 2)}`}
                  </td>
                  <td className="py-1.5">{formatDecimal(line.line_total, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={cardClass}>
        <h2 className={sectionHeadingClass}>Totals</h2>
        <BillTotalsBreakdown {...billPreviewFromBill(bill)} />
        <p className="text-sm text-muted-foreground">
          Paid {formatDecimal(bill.paid_total, 2)} · Credit notes {formatDecimal(bill.credited_total, 2)} ·
          Balance {formatDecimal(bill.balance, 2)}
        </p>
        {bill.credit_notes.length > 0 ? (
          <ul className="text-sm text-muted-foreground">
            {bill.credit_notes.map((note) => (
              <li key={note.id}>
                {note.number} · {formatDecimal(note.grand_total, 2)}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      {bill.seller_terms ? (
        <section className={cardClass}>
          <h2 className={sectionHeadingClass}>Terms</h2>
          <p className="text-sm text-muted-foreground">{bill.seller_terms}</p>
        </section>
      ) : null}
    </div>
  );
}

function ProductSearchResults({
  query,
  matches,
  searching,
  pickedIds,
  onTogglePick,
  onAdd,
  onClearPick,
}: {
  query: string;
  matches: Product[];
  searching: boolean;
  pickedIds: Set<string>;
  onTogglePick: (productId: string) => void;
  onAdd: () => void;
  onClearPick: () => void;
}) {
  if (!query) {
    return null;
  }
  if (searching && matches.length === 0) {
    return (
      <p className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
        <Spinner />
        Searching
      </p>
    );
  }
  if (matches.length === 0) {
    return (
      <p className="px-3 py-2 text-sm text-muted-foreground">No products match that search.</p>
    );
  }

  const pickCount = pickedIds.size;

  return (
    <div className="grid gap-0">
      <ul className="grid max-h-64 gap-1.5 overflow-y-auto p-2">
        {matches.map((product) => {
          const checked = pickedIds.has(product.id);
          return (
            <li key={product.id}>
              <label
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-none border px-3 py-2.5 text-sm transition-colors",
                  checked
                    ? "border-foreground/35 bg-secondary/30"
                    : "border-foreground/15 bg-card hover:bg-secondary/20",
                )}
              >
                <input
                  type="checkbox"
                  className={billItemCheckboxClass}
                  checked={checked}
                  onChange={() => onTogglePick(product.id)}
                />
                <span className="min-w-0">
                  <span className="font-medium">{product.name}</span>
                  <span className="text-muted-foreground"> · {product.sku}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {formatDecimal(product.current_stock, 2)} in stock
                    {product.hsn_code ? ` · HSN ${product.hsn_code}` : ""}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className={cn(billItemActionBarClass, "px-3 pb-2")} aria-live="polite">
        <div
          className={cn(
            "flex w-full flex-wrap items-center justify-between gap-2 transition-opacity duration-150",
            pickCount === 0 && "pointer-events-none opacity-0",
          )}
          aria-hidden={pickCount === 0}
        >
          <span className="text-sm text-muted-foreground">
            {pickCount} product{pickCount === 1 ? "" : "s"} to add
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              onClick={onClearPick}
            >
              Deselect all
            </button>
            <Button type="button" size="sm" onClick={onAdd}>
              Add to bill
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomerResults({
  query,
  matches,
  searching,
  onSelect,
  onAddCustomer,
}: {
  query: string;
  matches: Customer[];
  searching: boolean;
  onSelect: (customer: Customer) => void;
  onAddCustomer: () => void;
}) {
  if (!query) {
    return null;
  }
  if (searching && matches.length === 0) {
    return (
      <p className="flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground">
        <Spinner />
        Searching
      </p>
    );
  }
  if (matches.length === 0) {
    return (
      <div className="grid gap-2 px-2 py-1.5">
        <p className="text-sm text-muted-foreground">No customer matches that search.</p>
        <Button type="button" variant="outline" size="sm" onClick={onAddCustomer}>
          Add customer
        </Button>
      </div>
    );
  }
  return (
    <ul className="max-h-64 overflow-y-auto">
      {matches.map((customer) => (
        <li key={customer.id}>
          <button
            type="button"
            onClick={() => onSelect(customer)}
            className="w-full rounded-none px-2 py-1.5 text-left text-sm hover:bg-muted"
          >
            {customerLabel(customer)}
          </button>
        </li>
      ))}
    </ul>
  );
}

function SelectedCustomer({ customer }: { customer: Customer }) {
  return (
    <div className="max-w-md rounded-none border border-border px-3 py-2 text-sm">
      <p className="font-medium">{customerLabel(customer)}</p>
      {customer.address ? <p className="text-muted-foreground">{customer.address}</p> : null}
      {customer.gstin ? <p className="text-muted-foreground">{customer.gstin}</p> : null}
    </div>
  );
}

function customerFromBill(bill: Bill | null): Customer | null {
  if (!bill?.customer_id) {
    return null;
  }
  return {
    id: bill.customer_id,
    name: bill.customer_name,
    phone: bill.customer_phone,
    address: bill.customer_address,
    state: bill.customer_state,
    gstin: bill.customer_gstin,
    outstanding: bill.balance,
  };
}

function customerLabel(customer: Customer): string {
  const detail = [customer.phone, customer.state].filter(Boolean).join(" · ");
  return detail ? `${customer.name} · ${detail}` : customer.name;
}

function linesFromBill(bill: Bill | null): DraftLine[] {
  if (!bill || bill.lines.length === 0) {
    return [];
  }
  return bill.lines.map((line) => ({
    key: line.id,
    productId: line.product_id,
    name: line.name,
    sku: line.sku,
    hsnCode: line.hsn_code,
    quantity: line.quantity,
    rate: line.rate,
    gstPercent: line.gst_percent,
  }));
}

function lineFromProduct(product: Product): DraftLine {
  return {
    key: crypto.randomUUID(),
    productId: product.id,
    name: product.name,
    sku: product.sku,
    hsnCode: product.hsn_code ?? "",
    quantity: "1",
    rate: product.selling_price ?? "",
    gstPercent: product.gst_rate ?? "",
  };
}

function hasBillItemDraft(lines: DraftLine[]) {
  return lines.some((line) => line.productId.trim().length > 0);
}

function PaymentCard({ bill, onSaved }: { bill: Bill; onSaved: (bill: Bill) => void }) {
  const [method, setMethod] = useState("cash");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const referenceLabel =
    method === "upi" ? "UPI transaction id" : method === "pos" ? "POS reference" : "Bank reference";
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onPay() {
    setBusy(true);
    setError(null);
    try {
      onSaved(await addPayment(bill.id, { method, amount, reference, note }));
      setAmount("");
      setReference("");
      setNote("");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not record the payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={cardClass}>
      <h2 className={sectionHeadingClass}>Payments</h2>
      <ul className="grid gap-1 text-sm">
        {bill.payments.map((payment) => (
          <li key={payment.id}>
            {payment.method} · {formatDecimal(payment.amount, 2)}
            {payment.reference ? ` · ${payment.reference}` : ""}
            {payment.note ? ` · ${payment.note}` : ""}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Payment method"
          className={selectClass}
          value={method}
          onChange={(event) => setMethod(event.target.value)}
        >
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="pos">POS</option>
          <option value="bank">Bank</option>
        </select>
        <Input
          aria-label="Payment amount"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className="w-32"
        />
        {method === "cash" ? null : (
          <Input
            aria-label={referenceLabel}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder={referenceLabel}
            maxLength={64}
            className="w-52"
          />
        )}
        <Input
          aria-label="Payment note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="w-48"
        />
        <Button
          type="button"
          loading={busy}
          disabled={!amount.trim() || (method !== "cash" && !reference.trim())}
          onClick={() => void onPay()}
        >
          Record payment
        </Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </section>
  );
}

function CreditCard({ bill, onSaved }: { bill: Bill; onSaved: (bill: Bill) => void }) {
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onIssue() {
    const lines = bill.lines
      .map((line) => ({ bill_line_id: line.id, quantity: quantities[line.id]?.trim() ?? "" }))
      .filter((line) => line.quantity && line.quantity !== "0");
    setBusy(true);
    setError(null);
    try {
      await issueCreditNote(bill.id, lines);
      onSaved(await getBill(bill.id));
      setQuantities({});
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not issue the credit note.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={cardClass}>
      <h2 className={sectionHeadingClass}>Credit note</h2>
      <p className="text-sm text-muted-foreground">
        Enter the quantity to return. Stock comes back for those lines only.
      </p>
      {bill.lines.map((line) => (
        <label key={line.id} className="grid grid-cols-[1fr_6rem] items-center gap-2 text-sm">
          <span>
            {line.name}
            <span className="block text-xs text-muted-foreground">
              Sold {formatDecimal(line.quantity, 2)} · Returned {formatDecimal(line.returned_quantity, 2)}
            </span>
          </span>
          <Input
            aria-label={`Return ${line.name}`}
            inputMode="decimal"
            value={quantities[line.id] ?? ""}
            onChange={(event) =>
              setQuantities((current) => ({ ...current, [line.id]: event.target.value }))
            }
          />
        </label>
      ))}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="button" variant="outline" loading={busy} onClick={() => void onIssue()}>
        Issue credit note
      </Button>
    </section>
  );
}
