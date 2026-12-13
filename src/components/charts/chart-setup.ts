"use client";

import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";

let registered = false;

export function ensureChartsRegistered() {
  if (registered) {
    return;
  }
  ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
  registered = true;
}