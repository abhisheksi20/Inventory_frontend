"use client";

import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";

import {
  getProduct,
  listCategories,
  listProducts,
  listTags,
  listUnits,
} from "@/features/inventory/api/inventory.api";
import { nextProductListPage } from "@/lib/utils/infinite-query";
import type { ProductListQuery } from "@/features/inventory/schemas/product";

const PRODUCT_SEARCH_PAGE_SIZE = 20;

export function useProductList(
  query: ProductListQuery,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["inventory", "products", query],
    queryFn: ({ signal }) => listProducts(query, signal),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  });
}

export function useInfiniteProductSearch(search: string) {
  const cleaned = search.trim();
  return useInfiniteQuery({
    queryKey: ["inventory", "products", "search", cleaned],
    queryFn: ({ pageParam, signal }) =>
      listProducts(
        {
          page: pageParam,
          page_size: PRODUCT_SEARCH_PAGE_SIZE,
          status: "active",
          sort_by: "name",
          sort_order: "asc",
          search: cleaned,
        },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => nextProductListPage(lastPage.meta),
    enabled: cleaned.length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useProduct(productId: string) {
  return useQuery({
    queryKey: ["inventory", "products", productId],
    queryFn: () => getProduct(productId),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["inventory", "categories"],
    queryFn: listCategories,
  });
}

export function useUnits() {
  return useQuery({
    queryKey: ["inventory", "units"],
    queryFn: listUnits,
  });
}

export function useTags() {
  return useQuery({
    queryKey: ["inventory", "tags"],
    queryFn: listTags,
  });
}
