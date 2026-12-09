import { ProductList } from "@/features/inventory/components/product-list";
import { productQueryFromSearchParams } from "@/features/inventory/utils/query";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <main className="px-6 py-8">
      <ProductList query={productQueryFromSearchParams(params)} />
    </main>
  );
}
