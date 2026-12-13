"use client";

import { Bar, Doughnut } from "react-chartjs-2";

import { ChartPanel } from "@/components/charts/chart-panel";
import { ensureChartsRegistered } from "@/components/charts/chart-setup";
import {
  moneyAmount,
  useChartColors,
  useChartLabelColor,
} from "@/components/charts/use-chart-colors";
import type { GstSummary } from "@/features/billing/schemas/billing";

ensureChartsRegistered();

type GstSummaryChartsProps = {
  data: GstSummary;
};

export function GstSummaryCharts({ data }: GstSummaryChartsProps) {
  const colors = useChartColors();
  const labelColor = useChartLabelColor();
  const cgst = moneyAmount(data.cgst);
  const sgst = moneyAmount(data.sgst);
  const igst = moneyAmount(data.igst);
  const taxable = moneyAmount(data.taxable);
  const total = moneyAmount(data.grand_total);
  const taxParts = [
    { label: "CGST", value: cgst },
    { label: "SGST", value: sgst },
    { label: "IGST", value: igst },
  ].filter((part) => part.value > 0);

  if (total <= 0 && taxable <= 0 && taxParts.length === 0) {
    return <p className="text-sm text-muted-foreground">No confirmed sales for this month.</p>;
  }

  const taxPartColors = taxParts.map((_, index) => colors[index % colors.length]);

  const taxBar = {
    labels: taxParts.map((part) => part.label),
    datasets: [
      {
        label: "Tax",
        data: taxParts.map((part) => part.value),
        backgroundColor: taxPartColors,
        borderColor: taxPartColors,
        borderWidth: 1,
      },
    ],
  };

  const taxDoughnut = {
    labels: taxParts.map((part) => part.label),
    datasets: [
      {
        data: taxParts.map((part) => part.value),
        backgroundColor: taxPartColors,
        borderColor: taxPartColors,
        borderWidth: 1,
      },
    ],
  };

  const monthSliceColors = [colors[1], colors[3]];

  const monthMix = {
    labels: ["Taxable", "Tax total"],
    datasets: [
      {
        data: [taxable, Math.max(cgst + sgst + igst, 0)],
        backgroundColor: monthSliceColors,
        borderColor: monthSliceColors,
        borderWidth: 1,
      },
    ],
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {taxParts.length > 0 ? (
        <ChartPanel title="GST split (CGST / SGST / IGST)">
          <Bar
            data={taxBar}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { ticks: { color: labelColor } },
                y: { ticks: { color: labelColor }, beginAtZero: true },
              },
            }}
          />
        </ChartPanel>
      ) : null}
      {taxParts.length > 0 ? (
        <ChartPanel title="GST composition">
          <Doughnut
            data={taxDoughnut}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: "bottom", labels: { color: labelColor } } },
            }}
          />
        </ChartPanel>
      ) : null}
      {taxable > 0 || total > 0 ? (
        <ChartPanel title="Taxable vs tax">
          <Doughnut
            data={monthMix}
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