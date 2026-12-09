import type { ProductListQuery } from "@/features/inventory/schemas/product";

const SORT_FIELDS = [
  "name",
  "sku",
  "created_at",
  "updated_at",
  "current_stock",
  "selling_price",
] as const;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export const DEFAULT_PRODUCT_LIST_QUERY: ProductListQuery = {
  page: 1,
  page_size: 20,
  status: "active",
  sort_by: "name",
  sort_order: "asc",
  search: undefined,
};

export function isDefaultProductListQuery(query: ProductListQuery): boolean {
  return (
    query.page === DEFAULT_PRODUCT_LIST_QUERY.page &&
    query.page_size === DEFAULT_PRODUCT_LIST_QUERY.page_size &&
    query.status === DEFAULT_PRODUCT_LIST_QUERY.status &&
    query.sort_by === DEFAULT_PRODUCT_LIST_QUERY.sort_by &&
    query.sort_order === DEFAULT_PRODUCT_LIST_QUERY.sort_order &&
    (query.search?.trim() ?? "") === ""
  );
}

export function productQueryFromSearchParams(
  params: Record<string, string | string[] | undefined>,
): ProductListQuery {
  const page = Number(first(params.page) ?? "1");
  const pageSize = Number(first(params.page_size) ?? "20");
  const status = first(params.status);
  const sortBy = first(params.sort_by);
  const sortOrder = first(params.sort_order);
  const search = first(params.search)?.trim();

  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    page_size:
      Number.isInteger(pageSize) && pageSize >= 1 && pageSize <= 100 ? pageSize : 20,
    status: status === "archived" || status === "all" ? status : "active",
    sort_by: SORT_FIELDS.includes(sortBy as (typeof SORT_FIELDS)[number])
      ? (sortBy as ProductListQuery["sort_by"])
      : "name",
    sort_order: sortOrder === "desc" ? "desc" : "asc",
    search: search || undefined,
  };
}

export function productQueryToSearchParams(query: ProductListQuery): string {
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
  return params.toString();
}
