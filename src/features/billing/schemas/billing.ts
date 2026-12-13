import { z } from "zod";

const identifier = z.guid();
const money = z.string();

export const sellerProfileSchema = z.object({
  legal_name: z.string(),
  address: z.string(),
  state: z.string(),
  phone: z.string(),
  country_code: z.string(),
  gstin: z.string(),
  invoice_prefix: z.string(),
  terms: z.string(),
});

export const gstRateSchema = z.object({
  id: identifier,
  percent: money,
});

export const gstRateListSchema = z.object({
  data: z.array(gstRateSchema),
});

export const customerSchema = z.object({
  id: identifier,
  name: z.string(),
  phone: z.string(),
  address: z.string(),
  state: z.string(),
  gstin: z.string(),
  outstanding: money,
});

export const listPageMetaSchema = z.object({
  offset: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
});

export const customerListSchema = z.object({
  data: z.array(customerSchema),
  meta: listPageMetaSchema.optional(),
});

export const billLineSchema = z.object({
  id: identifier,
  product_id: identifier,
  name: z.string(),
  sku: z.string(),
  hsn_code: z.string(),
  quantity: money,
  rate: money,
  gst_percent: money,
  taxable: money,
  cgst: money,
  sgst: money,
  igst: money,
  line_total: money,
  returned_quantity: money,
});

export const billSchema = z.object({
  id: identifier,
  status: z.enum(["draft", "confirmed", "cancelled"]),
  number: z.string().nullable(),
  customer_id: identifier.nullable(),
  customer_name: z.string(),
  seller_name: z.string(),
  seller_address: z.string(),
  seller_state: z.string(),
  seller_phone: z.string(),
  seller_gstin: z.string(),
  seller_terms: z.string(),
  customer_phone: z.string(),
  customer_address: z.string(),
  customer_state: z.string(),
  customer_gstin: z.string(),
  subtotal: money,
  tax_total: money,
  round_off: money,
  grand_total: money,
  paid_total: money,
  credited_total: money,
  balance: money,
  lines: z.array(billLineSchema),
  payments: z.array(
    z.object({
      id: identifier,
      method: z.string(),
      amount: money,
      reference: z.string(),
      note: z.string(),
    }),
  ),
  credit_notes: z.array(
    z.object({
      id: identifier,
      number: z.string().nullable(),
      grand_total: money,
    }),
  ),
});

export const billSummarySchema = z.object({
  id: identifier,
  status: z.enum(["draft", "confirmed", "cancelled"]),
  number: z.string().nullable(),
  customer_name: z.string(),
  grand_total: money,
});

export const billListSchema = z.object({
  data: z.array(billSummarySchema),
});

export const supplierSchema = customerSchema.omit({ outstanding: true });
export const supplierListSchema = z.object({
  data: z.array(supplierSchema),
  meta: listPageMetaSchema.optional(),
});

export const purchaseLineSchema = z.object({
  id: identifier,
  product_id: identifier,
  name: z.string(),
  sku: z.string(),
  quantity: money,
  rate: money,
  line_total: money,
});

export const purchaseSchema = z.object({
  id: identifier,
  status: z.enum(["draft", "confirmed", "cancelled"]),
  number: z.string().nullable(),
  supplier_id: identifier.nullable(),
  supplier_name: z.string(),
  supplier_phone: z.string(),
  supplier_address: z.string(),
  supplier_state: z.string(),
  supplier_gstin: z.string(),
  subtotal: money,
  lines: z.array(purchaseLineSchema),
});

export const purchaseSummarySchema = z.object({
  id: identifier,
  status: z.enum(["draft", "confirmed", "cancelled"]),
  number: z.string().nullable(),
  supplier_name: z.string(),
  subtotal: money,
});

export const purchaseListSchema = z.object({ data: z.array(purchaseSummarySchema) });

export const dayBookSchema = z.object({
  date: z.string(),
  bills: z.array(
    z.object({
      id: identifier,
      number: z.string().nullable(),
      customer_name: z.string(),
      taxable: money,
      tax_total: money,
      grand_total: money,
    }),
  ),
  credits: z.array(
    z.object({
      id: identifier,
      number: z.string().nullable(),
      customer_name: z.string(),
      grand_total: money,
    }),
  ),
  taxable: money,
  tax_total: money,
  grand_total: money,
  credit_total: money,
});

export const gstSummarySchema = z.object({
  month: z.string(),
  taxable: money,
  cgst: money,
  sgst: money,
  igst: money,
  grand_total: money,
});

export const billPreviewLineSchema = z.object({
  product_id: identifier,
  name: z.string(),
  sku: z.string(),
  hsn_code: z.string(),
  quantity: money,
  rate: money,
  gst_percent: money,
  taxable: money,
  cgst: money,
  sgst: money,
  igst: money,
  line_total: money,
});

export const billTaxSummaryRowSchema = z.object({
  gst_percent: money,
  taxable: money,
  cgst: money,
  sgst: money,
  igst: money,
});

export const billPreviewSchema = z.object({
  interstate: z.boolean(),
  subtotal: money,
  cgst_total: money,
  sgst_total: money,
  igst_total: money,
  tax_total: money,
  round_off: money,
  grand_total: money,
  tax_summary: z.array(billTaxSummaryRowSchema),
  lines: z.array(billPreviewLineSchema),
});

export type BillPreview = z.infer<typeof billPreviewSchema>;

export type SellerProfile = z.infer<typeof sellerProfileSchema>;
export type GstRateList = z.infer<typeof gstRateListSchema>;
export type Customer = z.infer<typeof customerSchema>;
export type CustomerList = z.infer<typeof customerListSchema>;
export type Bill = z.infer<typeof billSchema>;
export type BillList = z.infer<typeof billListSchema>;
export type Supplier = z.infer<typeof supplierSchema>;
export type SupplierList = z.infer<typeof supplierListSchema>;
export type Purchase = z.infer<typeof purchaseSchema>;
export type PurchaseList = z.infer<typeof purchaseListSchema>;
export type DayBook = z.infer<typeof dayBookSchema>;
export type GstSummary = z.infer<typeof gstSummarySchema>;
