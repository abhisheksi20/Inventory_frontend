import { Suspense } from "react";

import { CardsSkeleton } from "@/components/ui/skeleton";
import { PurchaseEditor } from "@/features/billing/components/purchase-editor";

export default function PurchasePage({ params }: { params: Promise<{ purchaseId: string }> }) {
  return (
    <main className="px-6 py-8">
      <Suspense fallback={<CardsSkeleton label="Loading purchase" />}>
        <ResolvedPurchase params={params} />
      </Suspense>
    </main>
  );
}

async function ResolvedPurchase({ params }: { params: Promise<{ purchaseId: string }> }) {
  const { purchaseId } = await params;
  return <PurchaseEditor purchaseId={purchaseId} />;
}
