import { Suspense } from "react";

import { ProductEditor } from "@/features/inventory/components/product-editor";
import { FormSkeleton } from "@/components/ui/skeleton";

export default function EditProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  return (
    <main className="px-6 py-8">
      <Suspense fallback={<FormSkeleton fields={8} label="Loading product" />}>
        <ResolvedProduct params={params} />
      </Suspense>
    </main>
  );
}

async function ResolvedProduct({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  return <ProductEditor productId={productId} />;
}
