"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ResetFiltersButton } from "@/components/ui/reset-filters-button";
import { SearchInput } from "@/components/ui/search-input";
import { Spinner } from "@/components/ui/spinner";
import { useBills } from "@/features/billing/api/billing.queries";
import { formatDecimal } from "@/features/inventory/utils/decimal";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";

const selectClass =
  "h-8 w-full shrink-0 rounded-none border border-input bg-card px-2 text-sm sm:w-40";

type BillFiltersDraft = {
  q: string;
  status: string;
  dateFrom: string;
  dateTo: string;
};

const DEFAULT_BILL_FILTERS: BillFiltersDraft = {
  q: "",
  status: "",
  dateFrom: "",
  dateTo: "",
};

export function BillList() {
  const [draft, setDraft] = useState<BillFiltersDraft>(DEFAULT_BILL_FILTERS);
  const debouncedDraft = useDebouncedValue(draft, 300);
  const filters = useMemo(
    () => ({
      q: debouncedDraft.q.trim(),
      status: debouncedDraft.status,
      date_from: debouncedDraft.dateFrom,
      date_to: debouncedDraft.dateTo,
    }),
    [debouncedDraft],
  );
  const bills = useBills(filters);
  const filtersSynced =
    debouncedDraft.q === draft.q &&
    debouncedDraft.status === draft.status &&
    debouncedDraft.dateFrom === draft.dateFrom &&
    debouncedDraft.dateTo === draft.dateTo;
  const searchLoading = bills.isFetching && filtersSynced && draft.q.trim().length > 0;
  const hasActiveFilters =
    draft.q.trim() !== "" ||
    draft.status !== "" ||
    draft.dateFrom !== "" ||
    draft.dateTo !== "";

  function resetFilters() {
    setDraft(DEFAULT_BILL_FILTERS);
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bills</h1>
          <p className="text-sm text-muted-foreground">
            A draft leaves stock unchanged. Approval reduces tracked stock once.
          </p>
        </div>
        <Link href="/bills/new" className={buttonVariants()}>
          New bill
        </Link>
      </div>
      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <SearchInput
          aria-label="Search bills"
          value={draft.q}
          loading={searchLoading}
          onChange={(event) => setDraft((current) => ({ ...current, q: event.target.value }))}
          onClear={() => setDraft((current) => ({ ...current, q: "" }))}
          placeholder="Number or customer"
          className="w-full lg:w-56"
        />
        <select
          aria-label="Bill status"
          value={draft.status}
          onChange={(event) =>
            setDraft((current) => ({ ...current, status: event.target.value }))
          }
          className={selectClass}
        >
          <option value="">Any status</option>
          <option value="draft">Draft</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <div className="flex w-full shrink-0 gap-2 lg:w-auto">
          <Input
            aria-label="From date"
            type="date"
            value={draft.dateFrom}
            onChange={(event) =>
              setDraft((current) => ({ ...current, dateFrom: event.target.value }))
            }
            className="min-w-0 w-full shrink-0 sm:w-36"
          />
          <Input
            aria-label="To date"
            type="date"
            value={draft.dateTo}
            onChange={(event) =>
              setDraft((current) => ({ ...current, dateTo: event.target.value }))
            }
            className="min-w-0 w-full shrink-0 sm:w-36"
          />
        </div>
        <ResetFiltersButton onReset={resetFilters} disabled={!hasActiveFilters} />
        {bills.isFetching && filtersSynced ? (
          <Spinner aria-label="Updating bills" className="shrink-0" />
        ) : null}
      </div>
      {bills.isPending && !bills.data ? <ListSkeleton label="Loading bills" /> : null}
      {bills.isError ? (
        <p className="text-sm text-destructive">Could not load bills: {bills.error.message}</p>
      ) : null}
      {bills.data && bills.data.data.length === 0 ? (
        <p className="rounded-none border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          {filters.q || filters.status || filters.date_from || filters.date_to
            ? "No bills match these filters."
            : "No bills yet."}
        </p>
      ) : null}
      <ul className="grid gap-2" aria-busy={bills.isFetching}>
        {(bills.data?.data ?? []).map((bill) => (
          <li key={bill.id}>
            <Link
              href={`/bills/${bill.id}`}
              className="flex items-center justify-between rounded-none border border-border bg-card px-4 py-3 text-sm"
            >
              <span>
                <span className="font-medium">{bill.number ?? "Draft"}</span>
                <span className="text-muted-foreground"> · {bill.customer_name || "No customer"}</span>
              </span>
              <span>
                {bill.status} · {formatDecimal(bill.grand_total, 2)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}