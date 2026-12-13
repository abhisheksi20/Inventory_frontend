import { Suspense } from "react";

import { FormSkeleton } from "@/components/ui/skeleton";
import { SupplierEditor } from "@/features/billing/components/supplier-editor";

export default function EditSupplierPage({
  params,
}: {
  params: Promise<{ supplierId: string }>;
}) {
  return (
    <main className="px-6 py-8">
      <Suspense fallback={<FormSkeleton fields={5} label="Loading supplier" />}>
        <ResolvedSupplier params={params} />
      </Suspense>
    </main>
  );
}

async function ResolvedSupplier({
  params,
}: {
  params: Promise<{ supplierId: string }>;
}) {
  const { supplierId } = await params;
  return <SupplierEditor supplierId={supplierId} />;
}