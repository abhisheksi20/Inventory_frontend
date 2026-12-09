"use client";

import { Button } from "@/components/ui/button";

export default function InventoryError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="px-6 py-8">
      <div className="rounded-none border border-destructive/30 bg-destructive/5 px-4 py-6">
        <p className="text-sm font-medium">Inventory is unavailable</p>
        <p className="mt-1 text-sm text-muted-foreground">
          The page could not be displayed. Try again.
        </p>
        <Button className="mt-4" variant="outline" onClick={reset}>
          Try again
        </Button>
      </div>
    </main>
  );
}
