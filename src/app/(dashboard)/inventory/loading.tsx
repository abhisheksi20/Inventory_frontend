import { TableSkeleton } from "@/components/ui/skeleton";

export default function InventoryLoading() {
  return (
    <main className="space-y-4 px-6 py-8">
      <TableSkeleton label="Loading products" />
    </main>
  );
}
