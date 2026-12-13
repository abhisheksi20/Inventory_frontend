import { ZodError } from "zod";

import {
  billListSchema,
  billPreviewSchema,
  billSchema,
  customerListSchema,
  customerSchema,
  dayBookSchema,
  gstRateListSchema,
  gstRateSchema,
  gstSummarySchema,
  purchaseListSchema,
  purchaseSchema,
  sellerProfileSchema,
  supplierListSchema,
  supplierSchema,
  type Bill,
  type BillList,
  type BillPreview,
  type Customer,
  type CustomerList,
  type DayBook,
  type GstRateList,
  type GstSummary,
  type Purchase,
  type PurchaseList,
  type SellerProfile,
  type Supplier,
  type SupplierList,
} from "@/features/billing/schemas/billing";
import { ApiError, apiGet, apiGetBlob, apiPost, apiPut } from "@/lib/api-client/client";

function parse<T>(schema: { parse: (value: unknown) => T }, body: unknown, label: string): T {
  try {
    return schema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new ApiError(`${label} response was invalid`, 502, "INVALID_RESPONSE");
    }
    throw error;
  }
}

export async function getProfile(): Promise<SellerProfile> {
  return parse(sellerProfileSchema, await apiGet("/api/v1/billing/profile"), "Profile");
}

export async function saveProfile(body: SellerProfile): Promise<SellerProfile> {
  return parse(sellerProfileSchema, await apiPut("/api/v1/billing/profile", body), "Profile");
}

export async function listGstRates(): Promise<GstRateList> {
  return parse(gstRateListSchema, await apiGet("/api/v1/billing/gst-rates"), "GST rates");
}

export async function addGstRate(percent: string): Promise<void> {
  parse(gstRateSchema, await apiPost("/api/v1/billing/gst-rates", { percent }), "GST rate");
}

export async function listCustomers(): Promise<CustomerList> {
  return parse(customerListSchema, await apiGet("/api/v1/billing/customers"), "Customers");
}

export async function searchCustomers(
  query: string,
  paging?: { offset: number; limit?: number },
  signal?: AbortSignal,
): Promise<CustomerList> {
  const params = new URLSearchParams({ q: query });
  if (paging) {
    params.set("offset", String(paging.offset));
    params.set("limit", String(paging.limit ?? 20));
  }
  return parse(
    customerListSchema,
    await apiGet(`/api/v1/billing/customers?${params.toString()}`, { signal }),
    "Customers",
  );
}

export async function getCustomer(customerId: string): Promise<Customer> {
  return parse(
    customerSchema,
    await apiGet(`/api/v1/billing/customers/${customerId}`),
    "Customer",
  );
}

export async function addCustomer(
  body: Omit<Customer, "id" | "outstanding">,
): Promise<Customer> {
  return parse(customerSchema, await apiPost("/api/v1/billing/customers", body), "Customer");
}

export async function updateCustomer(
  customerId: string,
  body: Omit<Customer, "id" | "outstanding">,
): Promise<Customer> {
  return parse(
    customerSchema,
    await apiPut(`/api/v1/billing/customers/${customerId}`, body),
    "Customer",
  );
}

export async function listBills(
  filters: {
    q?: string;
    status?: string;
    date_from?: string;
    date_to?: string;
  } = {},
  signal?: AbortSignal,
): Promise<BillList> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params.set(key, value);
    }
  }
  const query = params.toString();
  return parse(
    billListSchema,
    await apiGet(`/api/v1/billing/bills${query ? `?${query}` : ""}`, { signal }),
    "Bills",
  );
}

export async function getBill(billId: string): Promise<Bill> {
  return parse(billSchema, await apiGet(`/api/v1/billing/bills/${billId}`), "Bill");
}

export async function downloadBillPdf(billId: string): Promise<{ blob: Blob; filename: string | null }> {
  return apiGetBlob(`/api/v1/billing/bills/${billId}/pdf`);
}

export async function saveBill(
  billId: string | null,
  body: {
    customer_id: string | null;
    lines: { product_id: string; quantity: string; rate: string; gst_percent: string }[];
  },
): Promise<Bill> {
  const response = billId
    ? await apiPut(`/api/v1/billing/bills/${billId}`, body)
    : await apiPost("/api/v1/billing/bills", body);
  return parse(billSchema, response, "Bill");
}

export type BillDraftPayload = {
  customer_id: string | null;
  lines: { product_id: string; quantity: string; rate: string; gst_percent: string }[];
};

export async function previewBill(
  body: BillDraftPayload,
  signal?: AbortSignal,
): Promise<BillPreview> {
  return parse(
    billPreviewSchema,
    await apiPost("/api/v1/billing/bills/preview", body, { signal }),
    "Bill preview",
  );
}

export async function approveBill(billId: string): Promise<Bill> {
  return parse(billSchema, await apiPost(`/api/v1/billing/bills/${billId}/approve`, {}), "Bill");
}

export async function cancelBill(billId: string): Promise<Bill> {
  return parse(billSchema, await apiPost(`/api/v1/billing/bills/${billId}/cancel`, {}), "Bill");
}

export async function addPayment(
  billId: string,
  body: { method: string; amount: string; reference: string; note: string },
): Promise<Bill> {
  return parse(billSchema, await apiPost(`/api/v1/billing/bills/${billId}/payments`, body), "Bill");
}

export async function issueCreditNote(
  billId: string,
  lines: { bill_line_id: string; quantity: string }[],
): Promise<void> {
  await apiPost(`/api/v1/billing/bills/${billId}/credit-notes`, { lines });
}

export async function listSuppliers(): Promise<{ data: Supplier[] }> {
  return parse(supplierListSchema, await apiGet("/api/v1/billing/suppliers"), "Suppliers");
}

export async function searchSuppliers(
  query: string,
  paging?: { offset: number; limit?: number },
  signal?: AbortSignal,
): Promise<SupplierList> {
  const params = new URLSearchParams({ q: query });
  if (paging) {
    params.set("offset", String(paging.offset));
    params.set("limit", String(paging.limit ?? 20));
  }
  return parse(
    supplierListSchema,
    await apiGet(`/api/v1/billing/suppliers?${params.toString()}`, { signal }),
    "Suppliers",
  );
}

export async function getSupplier(supplierId: string): Promise<Supplier> {
  return parse(
    supplierSchema,
    await apiGet(`/api/v1/billing/suppliers/${supplierId}`),
    "Supplier",
  );
}

export async function addSupplier(body: Omit<Supplier, "id">): Promise<Supplier> {
  return parse(supplierSchema, await apiPost("/api/v1/billing/suppliers", body), "Supplier");
}

export async function updateSupplier(
  supplierId: string,
  body: Omit<Supplier, "id">,
): Promise<Supplier> {
  return parse(
    supplierSchema,
    await apiPut(`/api/v1/billing/suppliers/${supplierId}`, body),
    "Supplier",
  );
}

export async function listPurchases(): Promise<PurchaseList> {
  return parse(purchaseListSchema, await apiGet("/api/v1/billing/purchases"), "Purchases");
}

export async function getPurchase(purchaseId: string): Promise<Purchase> {
  return parse(purchaseSchema, await apiGet(`/api/v1/billing/purchases/${purchaseId}`), "Purchase");
}

export async function savePurchase(
  purchaseId: string | null,
  body: {
    supplier_id: string | null;
    lines: { product_id: string; quantity: string; rate: string }[];
  },
): Promise<Purchase> {
  const response = purchaseId
    ? await apiPut(`/api/v1/billing/purchases/${purchaseId}`, body)
    : await apiPost("/api/v1/billing/purchases", body);
  return parse(purchaseSchema, response, "Purchase");
}

export async function confirmPurchase(purchaseId: string): Promise<Purchase> {
  return parse(
    purchaseSchema,
    await apiPost(`/api/v1/billing/purchases/${purchaseId}/confirm`, {}),
    "Purchase",
  );
}

export async function cancelPurchase(purchaseId: string): Promise<Purchase> {
  return parse(
    purchaseSchema,
    await apiPost(`/api/v1/billing/purchases/${purchaseId}/cancel`, {}),
    "Purchase",
  );
}

export async function getDayBook(date: string): Promise<DayBook> {
  const params = date ? `?date=${date}` : "";
  return parse(dayBookSchema, await apiGet(`/api/v1/billing/reports/day${params}`), "Day book");
}

export async function getGstSummary(month: string): Promise<GstSummary> {
  const params = month ? `?month=${month}` : "";
  return parse(gstSummarySchema, await apiGet(`/api/v1/billing/reports/gst${params}`), "GST summary");
}
