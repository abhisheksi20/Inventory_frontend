import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, test, vi } from "vitest";

import {
  createCategory,
  createProduct,
  createTag,
  updateProduct,
  listCategories,
  listTags,
  listUnits,
} from "@/features/inventory/api/inventory.api";
import { ProductForm } from "@/features/inventory/components/product-form";
import type { Product } from "@/features/inventory/schemas/product";

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/features/billing/api/billing.api", () => ({
  listGstRates: vi.fn().mockResolvedValue({ data: [] }),
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  createCategory: vi.fn(),
  createTag: vi.fn(),
  uploadProductMedia: vi.fn(),
  listCategories: vi.fn(),
  listTags: vi.fn(),
  listUnits: vi.fn(),
}));

function renderForm(product?: Product) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ProductForm product={product} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(createProduct).mockReset();
  vi.mocked(updateProduct).mockReset();
  vi.mocked(createCategory).mockReset();
  vi.mocked(createTag).mockReset();
  vi.mocked(listCategories).mockReset();
  vi.mocked(listTags).mockReset();
  vi.mocked(listUnits).mockReset();
  vi.mocked(listCategories).mockResolvedValue({ data: [] });
  vi.mocked(listTags).mockResolvedValue({ data: [] });
  vi.mocked(listUnits).mockResolvedValue({ data: [] });
  vi.mocked(createProduct).mockResolvedValue({
    id: "44444444-4444-4444-4444-444444444410",
    name: "Blue Pen",
    sku: "SKU-PEN-009",
    barcode: null,
    description: null,
    note: null,
    tags: [],
    media: [],
    category: null,
    unit: null,
    purchase_price: "5.5000",
    selling_price: "12.0000",
    opening_stock: "20.0000",
    current_stock: "20.0000",
    low_stock_threshold: "2.0000",
    track_inventory: true,
    status: "active",
    created_at: "2026-11-23T00:00:00Z",
    updated_at: "2026-11-23T00:00:00Z",
  });
});

test("submits decimal strings and does not send a tenant id", async () => {
  renderForm();

  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Blue Pen" } });
  fireEvent.change(screen.getByLabelText("SKU"), { target: { value: "SKU-PEN-009" } });
  fireEvent.change(screen.getByLabelText("Purchase price"), { target: { value: "5.5" } });
  fireEvent.change(screen.getByLabelText("Selling price"), { target: { value: "12" } });
  fireEvent.change(screen.getByLabelText("Opening stock"), { target: { value: "20" } });
  fireEvent.change(screen.getByLabelText("Low stock threshold"), { target: { value: "2" } });
  fireEvent.click(screen.getByRole("button", { name: "Save product" }));

  await waitFor(() => expect(createProduct).toHaveBeenCalledTimes(1));
  const payload = vi.mocked(createProduct).mock.calls[0][0];
  expect(payload).toEqual({
    name: "Blue Pen",
    sku: "SKU-PEN-009",
    barcode: null,
    description: null,
    category_id: null,
    unit_id: null,
    purchase_price: "5.5",
    selling_price: "12",
    opening_stock: "20",
    low_stock_threshold: "2",
    track_inventory: true,
    note: null,
    tag_ids: [],
    hsn_code: null,
    gst_rate: null,
  });
  expect(payload).not.toHaveProperty("tenant_id");
});

test("adds a category and tags, keeps the note, and links back to inventory", async () => {
  const categoryId = "33333333-3333-3333-3333-333333333399";
  const existingTagId = "55555555-5555-5555-5555-555555555501";
  const createdTagId = "55555555-5555-5555-5555-555555555502";
  vi.mocked(listTags).mockResolvedValue({
    data: [{ id: existingTagId, name: "Clearance" }],
  });
  vi.mocked(createCategory).mockResolvedValue({ id: categoryId, name: "Hardware" });
  vi.mocked(createTag).mockResolvedValue({ id: createdTagId, name: "Seasonal" });
  renderForm();

  expect(screen.getByRole("link", { name: "Back" })).toHaveAttribute("href", "/inventory");
  fireEvent.change(await screen.findByLabelText("New category"), {
    target: { value: "Hardware" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add category" }));
  expect(await screen.findByRole("option", { name: "Hardware" })).toBeInTheDocument();
  expect(screen.getByLabelText("Category")).toHaveValue(categoryId);

  fireEvent.click(await screen.findByRole("button", { name: "Clearance" }));
  fireEvent.change(screen.getByLabelText("New tag"), { target: { value: "Seasonal" } });
  fireEvent.click(screen.getByRole("button", { name: "Add tag" }));
  await waitFor(() => expect(createTag).toHaveBeenCalledWith("Seasonal"));

  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Blue Pen" } });
  fireEvent.change(screen.getByLabelText("SKU"), { target: { value: "SKU-PEN-009" } });
  fireEvent.change(screen.getByLabelText("Note"), { target: { value: "Shelf A" } });
  fireEvent.click(screen.getByRole("button", { name: "Save product" }));

  await waitFor(() => expect(createProduct).toHaveBeenCalledTimes(1));
  const payload = vi.mocked(createProduct).mock.calls[0][0];
  expect(payload.category_id).toBe(categoryId);
  expect(payload.note).toBe("Shelf A");
  expect(payload.tag_ids).toEqual([existingTagId, createdTagId]);
  expect(payload).not.toHaveProperty("tenant_id");
});

test("fills an existing product and saves the edited fields", async () => {
  const existing: Product = {
    id: "44444444-4444-4444-4444-444444444401",
    name: "100% Cotton Shirt",
    sku: "SKU-SHIRT-001",
    barcode: "8901000000011",
    description: "Cotton shirt",
    note: "Folded",
    tags: [],
    media: [],
    category: null,
    unit: null,
    purchase_price: "300.0000",
    selling_price: "499.0000",
    opening_stock: "25.0000",
    current_stock: "25.0000",
    low_stock_threshold: "5.0000",
    track_inventory: true,
    status: "active",
    created_at: "2026-11-22T19:01:36.526406Z",
    updated_at: "2026-11-22T19:01:36.526406Z",
  };
  vi.mocked(updateProduct).mockResolvedValue({ ...existing, name: "Cotton Shirt" });
  renderForm(existing);

  expect(screen.getByRole("heading", { name: "Edit product" })).toBeInTheDocument();
  expect(screen.getByLabelText("Name")).toHaveValue("100% Cotton Shirt");
  expect(screen.getByLabelText("SKU")).toHaveValue("SKU-SHIRT-001");
  expect(screen.getByLabelText("Note")).toHaveValue("Folded");
  expect(screen.getByLabelText("Selling price")).toHaveValue("499.0000");
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Cotton Shirt" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await waitFor(() => expect(updateProduct).toHaveBeenCalledTimes(1));
  expect(createProduct).not.toHaveBeenCalled();
  expect(vi.mocked(updateProduct).mock.calls[0][0]).toBe(existing.id);
  expect(vi.mocked(updateProduct).mock.calls[0][1].name).toBe("Cotton Shirt");
  expect(vi.mocked(updateProduct).mock.calls[0][1].selling_price).toBe("499.0000");
});
