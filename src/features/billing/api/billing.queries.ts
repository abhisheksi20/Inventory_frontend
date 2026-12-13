"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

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
} from "@/features/billing/api/billing.api";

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
  return useQuery({
    queryKey: ["billing", "customers", "search", cleaned],
    queryFn: ({ signal }) => searchCustomers(cleaned, signal),
    enabled: cleaned.length > 0,
    retry: false,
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
