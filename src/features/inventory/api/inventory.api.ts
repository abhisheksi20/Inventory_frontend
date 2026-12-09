import { z, ZodError } from "zod";

import {
  ApiError,
  apiGet,
  apiGetBlob,
  apiPost,
  apiPostForm,
  apiPut,
  apiUrl,
} from "@/lib/api-client/client";
import {
  categoryListSchema,
  categorySchema,
  createProductSchema,
  documentDraftSchema,
  documentResultSchema,
  importAcceptedSchema,
  importEventSchema,
  mediaSchema,
  productListSchema,
  productSchema,
  tagListSchema,
  tagSchema,
  unitListSchema,
  type CategoryList,
  type CreateProductInput,
  type MediaItem,
  type Product,
  type ProductList,
  type ProductListQuery,
  type TagList,
  type UnitList,
} from "@/features/inventory/schemas/product";

export async function listProducts(
  query: ProductListQuery,
  signal?: AbortSignal,
): Promise<ProductList> {
  const params = new URLSearchParams({
    page: String(query.page),
    page_size: String(query.page_size),
    status: query.status,
    sort_by: query.sort_by,
    sort_order: query.sort_order,
  });
  if (query.search) {
    params.set("search", query.search);
  }
  const body = await apiGet(`/api/v1/inventory/products?${params.toString()}`, { signal });
  try {
    return productListSchema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error("The inventory response did not match the expected format.");
    }
    throw error;
  }
}

export async function getProduct(productId: string): Promise<Product> {
  const response = await apiGet(`/api/v1/inventory/products/${productId}`);
  try {
    return productSchema.parse(response);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error("The inventory response did not match the expected format.");
    }
    throw error;
  }
}

export async function updateProduct(
  productId: string,
  input: CreateProductInput,
): Promise<Product> {
  const body = createProductSchema.parse(input);
  const response = await apiPut(`/api/v1/inventory/products/${productId}`, body);
  try {
    return productSchema.parse(response);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error("The inventory response did not match the expected format.");
    }
    throw error;
  }
}

export async function createProduct(input: CreateProductInput): Promise<Product> {
  const body = createProductSchema.parse(input);
  const response = await apiPost("/api/v1/inventory/products", body);
  try {
    return productSchema.parse(response);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error("The inventory response did not match the expected format.");
    }
    throw error;
  }
}

export async function listCategories(): Promise<CategoryList> {
  return categoryListSchema.parse(await apiGet("/api/v1/inventory/categories"));
}

export async function listUnits(): Promise<UnitList> {
  return unitListSchema.parse(await apiGet("/api/v1/inventory/units"));
}

export async function createCategory(name: string) {
  return categorySchema.parse(await apiPost("/api/v1/inventory/categories", { name }));
}

export async function listTags(): Promise<TagList> {
  return tagListSchema.parse(await apiGet("/api/v1/inventory/tags"));
}

export async function createTag(name: string) {
  return tagSchema.parse(await apiPost("/api/v1/inventory/tags", { name }));
}

type ImportEvent = z.infer<typeof importEventSchema>;

export async function uploadProductMedia(productId: string, file: File): Promise<MediaItem> {
  const body = new FormData();
  body.append("file", file);
  return mediaSchema.parse(
    await apiPostForm(`/api/v1/inventory/products/${productId}/media`, body),
  );
}

export async function readDocument(file: File) {
  const body = new FormData();
  body.append("file", file);
  return documentDraftSchema.parse(await apiPostForm("/api/v1/inventory/documents", body));
}

export async function confirmDocument(
  rows: Array<{
    action: "create" | "add_stock" | "skip";
    name: string;
    sku: string;
    product_id: string | null;
    quantity: string;
    purchase_price: string;
    selling_price: string;
  }>,
) {
  return documentResultSchema.parse(
    await apiPost("/api/v1/inventory/documents/confirm", { rows }),
  );
}

export async function downloadProductImportSample(): Promise<{
  blob: Blob;
  filename: string | null;
}> {
  return apiGetBlob("/api/v1/inventory/imports/sample", { accept: "text/csv" });
}

export async function importProducts(file: File): Promise<ImportEvent> {
  const source = new EventSource(apiUrl("/api/v1/inventory/imports/events"));
  const seen: ImportEvent[] = [];
  let notify: (() => void) | null = null;
  source.addEventListener("import", (event) => {
    const parsed = importEventSchema.safeParse(JSON.parse((event as MessageEvent).data));
    if (!parsed.success) {
      return;
    }
    seen.push(parsed.data);
    notify?.();
  });
  try {
    await waitUntilOpen(source);
    const body = new FormData();
    body.append("file", file);
    const job = importAcceptedSchema.parse(
      await apiPostForm("/api/v1/inventory/imports", body),
    );
    return await waitForImport(seen, job.id, (listener) => {
      notify = listener;
    });
  } finally {
    source.close();
  }
}

function waitUntilOpen(source: EventSource): Promise<void> {
  if (source.readyState === EventSource.OPEN) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(
      () => finish(new ApiError("Could not follow the import.", 503, "UPSTREAM_ERROR")),
      10_000,
    );
    const finish = (error?: Error) => {
      window.clearTimeout(timer);
      source.removeEventListener("open", onOpen);
      source.removeEventListener("error", onError);
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    };
    const onOpen = () => finish();
    const onError = () => {
      if (source.readyState === EventSource.CLOSED) {
        finish(new ApiError("Could not follow the import.", 503, "UPSTREAM_ERROR"));
      }
    };
    source.addEventListener("open", onOpen);
    source.addEventListener("error", onError);
  });
}

function waitForImport(
  seen: ImportEvent[],
  jobId: string,
  listen: (listener: () => void) => void,
): Promise<ImportEvent> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      listen(() => undefined);
      reject(new ApiError("Spreadsheet import timed out.", 504, "TIMEOUT"));
    }, 60_000);
    const finish = () => {
      const match = seen.find((event) => event.job_id === jobId);
      if (!match) {
        return false;
      }
      window.clearTimeout(timer);
      listen(() => undefined);
      if (match.status === "completed") {
        resolve(match);
      } else {
        reject(new ApiError(match.message || "Spreadsheet import failed.", 422, "VALIDATION_ERROR"));
      }
      return true;
    };
    listen(() => {
      finish();
    });
    finish();
  });
}

const lowStockSchema = z.object({
  data: z.array(
    z.object({
      id: z.guid(),
      name: z.string(),
      sku: z.string(),
      current_stock: z.string(),
      low_stock_threshold: z.string(),
    }),
  ),
});

const countSchema = z.object({
  product_id: z.guid(),
  previous: z.string(),
  counted: z.string(),
  delta: z.string(),
});

export async function listLowStock() {
  const body = await apiGet("/api/v1/inventory/low-stock");
  return lowStockSchema.parse(body);
}

export async function countStock(body: { product_id: string; counted: string; reason: string }) {
  const response = await apiPost("/api/v1/inventory/stock-counts", body);
  return countSchema.parse(response);
}
