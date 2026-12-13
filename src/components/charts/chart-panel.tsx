import type { ReactNode } from "react";

export function ChartPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="grid gap-2">
      <figcaption className="text-xs font-medium text-muted-foreground">{title}</figcaption>
      <div className="relative h-56 w-full min-h-44 sm:h-64">{children}</div>
    </figure>
  );
}