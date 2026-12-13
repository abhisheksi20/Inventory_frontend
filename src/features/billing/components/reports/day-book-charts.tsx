"use client";

import { Bar, Doughnut } from "react-chartjs-2";

import { ChartPanel } from "@/components/charts/chart-panel";
import { ensureChartsRegistered } from "@/components/charts/chart-setup";
import {
  cycleChartColors,
  moneyAmount,
  useChartColors,
  useChartLabelColor,
} from "@/components/charts/use-chart-colors";
import type { DayBook } from "@/features/billing/schemas/billing";

ensureChartsRegistered();

function billLabel(number: string | null, customerName: string): string {
  const head = number ?? "Draft";
  const name = customerName.length > 14 ? `${customerName.slice(0, 14)}…` : customerName;
  return `${head} · ${name}`;
}

type DayBookChartsProps = {
  data: DayBook;
};

export function DayBookCharts({ data }: DayBookChartsProps) {
  const colors = useChartColors();
  const labelColor = useChartLabelColor();
  const sales = moneyAmount(data.grand_total);
  const credits = moneyAmount(data.credit_total);
  const taxable = moneyAmount(data.taxable);
  const tax = moneyAmount(data.tax_total);
  const hasBills = data.bills.length > 0;
  const hasDayTotals = sales > 0 || credits > 0 || taxable > 0 || tax > 0;

  const billBarColors = cycleChartColors(colors, data.bills.length);

  const salesBar = {
    labels: data.bills.map((bill) => billLabel(bill.number, bill.customer_name)),
    datasets: [
      {
        label: "Sales",
        data: data.bills.map((bill) => moneyAmount(bill.grand_total)),
        backgroundColor: billBarColors,
        borderColor: billBarColors,
        borderWidth: 1,
      },
    ],
  };

  const daySliceColors = [colors[0], colors[4]];

  const dayMix = {
    labels: ["Sales", "Credits"],
    datasets: [
      {
        data: [sales, credits],
        backgroundColor: daySliceColors,
        borderColor: daySliceColors,
        borderWidth: 1,
      },
    ],
  };

  const taxSliceColors = [colors[1], colors[2]];

  const taxMix = {
    labels: ["Taxable", "Tax"],
    datasets: [
      {
        data: [taxable, tax],
        backgroundColor: taxSliceColors,
        borderColor: taxSliceColors,
        borderWidth: 1,
      },
    ],
  };

  if (!hasBills && !hasDayTotals) {
    return (
      <p className="text-sm text-muted-foreground">No confirmed bills or credits for this day.</p>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {hasBills ? (
        <ChartPanel title="Sales by bill">
          <Bar
            data={salesBar}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { ticks: { color: labelColor, maxRotation: 45, minRotation: 0 } },
                y: { ticks: { color: labelColor }, beginAtZero: true },
              },
            }}
          />
        </ChartPanel>
      ) : null}
      {hasDayTotals ? (
        <ChartPanel title="Sales vs credits">
          <Doughnut
            data={dayMix}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: "bottom", labels: { color: labelColor } } },
            }}
          />
        </ChartPanel>
      ) : null}
      {taxable > 0 || tax > 0 ? (
        <ChartPanel title="Taxable vs tax">
          <Doughnut
            data={taxMix}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: "bottom", labels: { color: labelColor } } },
            }}
          />
        </ChartPanel>
      ) : null}
    </div>
  );
}