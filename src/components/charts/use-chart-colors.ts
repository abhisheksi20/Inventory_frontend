"use client";

import { useEffect, useState } from "react";

const CHART_VARS = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"] as const;

const FALLBACK_COLORS = [
  "oklch(0.52 0.19 250)",
  "oklch(0.58 0.17 155)",
  "oklch(0.65 0.18 70)",
  "oklch(0.55 0.2 305)",
  "oklch(0.55 0.18 25)",
] as const;

export function cycleChartColors(colors: string[], count: number): string[] {
  return Array.from({ length: count }, (_, index) => colors[index % colors.length]);
}

function readColors(): string[] {
  if (typeof document === "undefined") {
    return [];
  }
  const styles = getComputedStyle(document.documentElement);
  return CHART_VARS.map((name) => styles.getPropertyValue(name).trim()).filter(Boolean);
}

export function useChartColors(): string[] {
  const [colors, setColors] = useState<string[]>(readColors);

  useEffect(() => {
    const sync = () => setColors(readColors());
    sync();
    const root = document.documentElement;
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return colors.length > 0 ? colors : [...FALLBACK_COLORS];
}

export function moneyAmount(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function useChartLabelColor(): string {
  const [color, setColor] = useState("oklch(0.45 0 0)");

  useEffect(() => {
    const sync = () => {
      if (typeof document === "undefined") {
        return;
      }
      const value = getComputedStyle(document.documentElement)
        .getPropertyValue("--muted-foreground")
        .trim();
      if (value) {
        setColor(value);
      }
    };
    sync();
    const root = document.documentElement;
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return color;
}