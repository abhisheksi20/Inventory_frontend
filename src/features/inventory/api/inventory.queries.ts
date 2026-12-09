"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import {
  getProduct,
  listCategories,
  listProducts,
  listTags,
  listUnits,
} from "@/features/inventory/api/inventory.api";
import type { ProductListQuery } from "@/features/inventory/schemas/product";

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
