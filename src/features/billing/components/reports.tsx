"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { ResetFiltersButton } from "@/components/ui/reset-filters-button";
import { CardsSkeleton } from "@/components/ui/skeleton";
import { getDayBook, getGstSummary } from "@/features/billing/api/billing.api";
import { DayBookCharts } from "@/features/billing/components/reports/day-book-charts";
import { GstSummaryCharts } from "@/features/billing/components/reports/gst-summary-charts";
import { formatDecimal } from "@/features/inventory/utils/decimal";

function todayInIst() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function Reports() {
  const [today, setToday] = useState("");
  const [date, setDate] = useState("");
  const [gstMonth, setGstMonth] = useState("");

  useEffect(() => {
    const day = todayInIst();
    setToday(day);
    setDate((current) => current || day);
    setGstMonth((current) => current || day.slice(0, 7));
  }, []);

  const day = useQuery({
    queryKey: ["billing", "reports", "day", date],
    queryFn: () => getDayBook(date),
    enabled: date.length > 0,
  });
  const gst = useQuery({
    queryKey: ["billing", "reports", "gst", gstMonth],
    queryFn: () => getGstSummary(gstMonth),
    enabled: gstMonth.length > 0,
  });

  return (
    <div className="grid w-full gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="text-sm text-muted-foreground">
          Sales for a day, and GST for a month. Credit notes reduce the month.
        </p>
      </div>
      <section className="grid gap-3 rounded-none border border-border bg-card p-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Day book</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Day"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="w-40"
            />
            <ResetFiltersButton
              onReset={() => setDate(todayInIst())}
              disabled={!today || date === today}
            />
          </div>
        </div>
        {day.isPending ? <CardsSkeleton label="Loading day book" /> : null}
        {day.data ? (
          <>
            <DayBookCharts data={day.data} />
            <ul className="grid gap-2 text-sm">
              {day.data.bills.map((bill) => (
                <li key={bill.id}>
                  <Link href={`/bills/${bill.id}`}>
                    {bill.number} · {bill.customer_name} · {formatDecimal(bill.grand_total, 2)}
                  </Link>
                </li>
              ))}
              {day.data.credits.map((note) => (
                <li key={note.id} className="text-muted-foreground">
                  {note.number} · {note.customer_name} · credit {formatDecimal(note.grand_total, 2)}
                </li>
              ))}
            </ul>
            <p className="text-sm">
              Taxable {formatDecimal(day.data.taxable, 2)} · Tax {formatDecimal(day.data.tax_total, 2)} ·
              Sales {formatDecimal(day.data.grand_total, 2)} · Credits {formatDecimal(day.data.credit_total, 2)}
            </p>
          </>
        ) : null}
      </section>
      <section className="grid gap-3 rounded-none border border-border bg-card p-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">GST summary</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Month"
              type="month"
              value={gstMonth}
              onChange={(event) => setGstMonth(event.target.value)}
              className="w-40"
            />
            <ResetFiltersButton
              onReset={() => setGstMonth(todayInIst().slice(0, 7))}
              disabled={!today || gstMonth === today.slice(0, 7)}
            />
          </div>
        </div>
        {gst.isPending ? <CardsSkeleton label="Loading GST summary" /> : null}
        {gst.data ? (
          <>
            <GstSummaryCharts data={gst.data} />
            <p className="text-sm">
            Taxable {formatDecimal(gst.data.taxable, 2)} · CGST {formatDecimal(gst.data.cgst, 2)} · SGST{" "}
            {formatDecimal(gst.data.sgst, 2)} · IGST {formatDecimal(gst.data.igst, 2)} · Total{" "}
            {formatDecimal(gst.data.grand_total, 2)}
          </p>
          </>
        ) : null}
      </section>
    </div>
  );
}
