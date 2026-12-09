import { z } from "zod";

const decimalString = z.string().regex(/^-?\d+(\.\d+)?$/);
const identifier = z.guid();

export const categorySchema = z.object({
  id: identifier,
  name: z.string(),
});

export const tagSchema = z.object({
  id: identifier,
  name: z.string(),
});

export const mediaSchema = z.object({
  id: identifier,
  content_type: z.string(),
  url: z.string(),
});

export const productSchema = z.object({
  id: identifier,
  name: z.string(),
  sku: z.string(),
  barcode: z.string().nullable(),
  description: z.string().nullable(),
  note: z.string().nullable(),
  tags: z.array(tagSchema),
  media: z.array(mediaSchema),
  category: categorySchema.nullable(),
  unit: z
    .object({
      id: identifier,
      name: z.string(),
      symbol: z.string(),
    })
    .nullable(),
  purchase_price: decimalString,
  selling_price: decimalString,
  opening_stock: decimalString,
  current_stock: decimalString,
  low_stock_threshold: decimalString,
  track_inventory: z.boolean(),
  hsn_code: z.string().nullable().optional(),
  gst_rate: z.string().nullable().optional(),
  status: z.enum(["active", "archived"]),
  created_at: z.string(),
  updated_at: z.string(),
});

export const productListSchema = z.object({
  data: z.array(productSchema),
  meta: z.object({
    page: z.number().int(),
    page_size: z.number().int(),
    total: z.number().int(),
  }),
});

export type Product = z.infer<typeof productSchema>;
export type ProductList = z.infer<typeof productListSchema>;

export const productListQuerySchema = z.object({
  page: z.number().int().min(1),
  page_size: z.number().int().min(1).max(100),
  search: z.string().max(200).optional(),
  status: z.enum(["active", "archived", "all"]),
  sort_by: z.enum([
    "name",
    "sku",
    "created_at",
    "updated_at",
    "current_stock",
    "selling_price",
  ]),
  sort_order: z.enum(["asc", "desc"]),
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

const money = z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d{1,4})?$/);

export const createProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  sku: z.string().trim().min(1).max(64),
  barcode: z.string().trim().max(64).nullable(),
  description: z.string().trim().max(4000).nullable(),
  category_id: identifier.nullable(),
  unit_id: identifier.nullable(),
  purchase_price: money,
  selling_price: money,
  opening_stock: money,
  low_stock_threshold: money,
  track_inventory: z.boolean(),
  note: z.string().trim().max(4000).nullable(),
  tag_ids: z.array(identifier),
  hsn_code: z
    .string()
    .trim()
    .regex(/^(\d{4}|\d{6}|\d{8})$/)
    .nullable(),
  gst_rate: z
    .string()
    .trim()
    .regex(/^(?:100(?:\.0{1,2})?|\d{1,2}(?:\.\d{1,2})?)$/)
    .nullable(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

export const categoryListSchema = z.object({
  data: z.array(categorySchema),
});

export const tagListSchema = z.object({
  data: z.array(tagSchema),
});

export const documentDraftSchema = z.object({
  rows: z.array(
    z.object({
      name: z.string(),
      quantity: z.string(),
      purchase_price: z.string(),
      selling_price: z.string(),
      sku: z.string(),
      match: z
        .object({
          id: identifier,
          name: z.string(),
          sku: z.string(),
        })
        .nullable(),
    }),
  ),
});

export const documentResultSchema = z.object({
  created_count: z.number().int().nonnegative(),
  stocked_count: z.number().int().nonnegative(),
});

export type DocumentDraft = z.infer<typeof documentDraftSchema>;

export const importAcceptedSchema = z.object({
  id: identifier,
  status: z.literal("accepted"),
});

export const importEventSchema = z.object({
  job_id: identifier,
  status: z.enum(["completed", "failed"]),
  created_count: z.number().int().nonnegative(),
  skipped_count: z.number().int().nonnegative().optional().default(0),
  message: z.string().nullable().optional(),
});

export const unitListSchema = z.object({
  data: z.array(
    z.object({
      id: identifier,
      name: z.string(),
      symbol: z.string(),
    }),
  ),
});

export type CategoryList = z.infer<typeof categoryListSchema>;
export type TagList = z.infer<typeof tagListSchema>;
export type MediaItem = z.infer<typeof mediaSchema>;
export type UnitList = z.infer<typeof unitListSchema>;
