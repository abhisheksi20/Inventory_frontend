"use client";

import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";

import {
  type BillDraftPayload,
  getBill,
  getCustomer,
  getProfile,
  listBills,
  listCustomers,
  listGstRates,
  listSuppliers,
  getSupplier,
  previewBill,
  searchCustomers,
  searchSuppliers,
} from "@/features/billing/api/billing.api";

const SEARCH_PAGE_SIZE = 20;

export function useGstRates() {
  return useQuery({
    queryKey: ["billing", "gst-rates"],
    queryFn: listGstRates,
    retry: false,
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ["billing", "profile"],
    queryFn: getProfile,
  });
}

export function useCustomers() {
  return useQuery({
    queryKey: ["billing", "customers"],
    queryFn: listCustomers,
  });
}

export function useCustomer(customerId: string) {
  return useQuery({
    queryKey: ["billing", "customers", customerId],
    queryFn: () => getCustomer(customerId),
  });
}

export function useSuppliers() {
  return useQuery({
    queryKey: ["billing", "suppliers"],
    queryFn: listSuppliers,
  });
}

export function useSupplier(supplierId: string) {
  return useQuery({
    queryKey: ["billing", "suppliers", supplierId],
    queryFn: () => getSupplier(supplierId),
  });
}

export function useCustomerSearch(query: string) {
  const cleaned = query.trim();
  return useInfiniteQuery({
    queryKey: ["billing", "customers", "search", cleaned],
    queryFn: ({ pageParam, signal }) =>
      searchCustomers(cleaned, { offset: pageParam, limit: SEARCH_PAGE_SIZE }, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const meta = lastPage.meta;
      if (!meta) {
        return undefined;
      }
      const next = meta.offset + lastPage.data.length;
      if (next >= meta.total) {
        return undefined;
      }
      return next;
    },
    enabled: cleaned.length > 0,
    retry: false,
    placeholderData: keepPreviousData,
  });
}

export function useSupplierSearch(query: string) {
  const cleaned = query.trim();
  return useInfiniteQuery({
    queryKey: ["billing", "suppliers", "search", cleaned],
    queryFn: ({ pageParam, signal }) =>
      searchSuppliers(cleaned, { offset: pageParam, limit: SEARCH_PAGE_SIZE }, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const meta = lastPage.meta;
      if (!meta) {
        return undefined;
      }
      const next = meta.offset + lastPage.data.length;
      if (next >= meta.total) {
        return undefined;
      }
      return next;
    },
    enabled: cleaned.length > 0,
    retry: false,
    placeholderData: keepPreviousData,
  });
}

export function useBills(filters: {
  q?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
} = {}) {
  return useQuery({
    queryKey: ["billing", "bills", filters],
    queryFn: ({ signal }) => listBills(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useBill(billId: string) {
  return useQuery({
    queryKey: ["billing", "bills", billId],
    queryFn: () => getBill(billId),
  });
}

export function useBillPreview(body: BillDraftPayload, enabled: boolean) {
  return useQuery({
    queryKey: ["billing", "bills", "preview", body],
    queryFn: ({ signal }) => previewBill(body, signal),
    enabled,
    placeholderData: keepPreviousData,
  });
}
