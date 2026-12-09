import { Suspense } from "react";

import { BillEditor } from "@/features/billing/components/bill-editor";
import { CardsSkeleton } from "@/components/ui/skeleton";

export default function BillPage({ params }: { params: Promise<{ billId: string }> }) {
  return (
    <main className="px-6 py-8">
      <Suspense fallback={<CardsSkeleton label="Loading bill" />}>
        <ResolvedBill params={params} />
      </Suspense>
    </main>
  );
}

async function ResolvedBill({ params }: { params: Promise<{ billId: string }> }) {
  const { billId } = await params;
  return <BillEditor billId={billId} />;
}
