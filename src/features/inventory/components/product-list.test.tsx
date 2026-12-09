import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, test, vi } from "vitest";

import { listProducts } from "@/features/inventory/api/inventory.api";
import { ProductList } from "@/features/inventory/components/product-list";
import type { ProductListQuery } from "@/features/inventory/schemas/product";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    className,
  }: {
    children: ReactNode;
    href: string;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  listProducts: vi.fn(),
  downloadProductImportSample: vi.fn(),
  importProducts: vi.fn(),
}));

const query: ProductListQuery = {
  page: 1,
  page_size: 20,
  status: "active",
  sort_by: "name",
  sort_order: "asc",
};

function renderList() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ProductList query={query} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(listProducts).mockReset();
});

test("shows an empty state when the inventory has no products", async () => {
  vi.mocked(listProducts).mockResolvedValue({
    data: [],
    meta: { page: 1, page_size: 20, total: 0 },
  });

  renderList();

  expect(await screen.findByText("No products found")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Download sample" })).toBeInTheDocument();
});

test("renders products returned by the inventory API", async () => {
  vi.mocked(listProducts).mockResolvedValue({
    data: [
      {
        id: "44444444-4444-4444-4444-444444444401",
        name: "100% Cotton Shirt",
        sku: "SKU-SHIRT-001",
        barcode: "8901000000011",
        description: "Cotton shirt tracked in pieces.",
        note: null,
        tags: [],
        media: [],
        category: {
          id: "33333333-3333-3333-3333-333333333301",
          name: "Apparel",
        },
        unit: {
          id: "22222222-2222-2222-2222-222222222201",
          name: "Pieces",
          symbol: "pcs",
        },
        purchase_price: "300.0000",
        selling_price: "499.0000",
        opening_stock: "25.0000",
        current_stock: "25.0000",
        low_stock_threshold: "5.0000",
        track_inventory: true,
        status: "active",
        created_at: "2026-11-22T19:01:36.526406Z",
        updated_at: "2026-11-22T19:01:36.526406Z",
      },
    ],
    meta: { page: 1, page_size: 20, total: 1 },
  });

  renderList();

  expect(await screen.findByRole("link", { name: "100% Cotton Shirt" })).toHaveAttribute(
    "href",
    "/inventory/44444444-4444-4444-4444-444444444401",
  );
  expect(screen.getByText("SKU-SHIRT-001")).toBeInTheDocument();
  expect(screen.getByText("499.00")).toBeInTheDocument();
});
