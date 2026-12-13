import type { listPageMetaSchema } from "@/features/billing/schemas/billing";
import type { z } from "zod";

type PageMeta = z.infer<typeof listPageMetaSchema>;

export function flattenPagedData<T>(pages: { data: T[] }[] | undefined): T[] {
  return pages?.flatMap((page) => page.data) ?? [];
}

export function hasMorePagedResults(
  pages: { data: unknown[]; meta?: PageMeta }[] | undefined,
): boolean {
  if (!pages?.length) {
    return false;
  }
  const last = pages.at(-1);
  if (!last?.meta) {
    return false;
  }
  return last.meta.offset + last.data.length < last.meta.total;
}

export function nextProductListPage(
  meta: { page: number; page_size: number; total: number } | undefined,
): number | undefined {
  if (!meta) {
    return undefined;
  }
  if (meta.page * meta.page_size >= meta.total) {
    return undefined;
  }
  return meta.page + 1;
}