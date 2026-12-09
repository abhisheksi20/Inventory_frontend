"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, useEffect, useState } from "react";
import { cn } from "cn";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Download,
  FileSpreadsheet,
  ScanLine,
  ImageOff,
  IndianRupee,
  Package,
  PackageOpen,
  PackagePlus,
  StickyNote,
  Tag,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ResetFiltersButton } from "@/components/ui/reset-filters-button";
import { SearchInput } from "@/components/ui/search-input";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { TableSkeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  downloadProductImportSample,
  importProducts,
} from "@/features/inventory/api/inventory.api";
import { useProductList } from "@/features/inventory/api/inventory.queries";
import type { Product, ProductListQuery } from "@/features/inventory/schemas/product";
import { decimalLessOrEqual, formatDecimal } from "@/features/inventory/utils/decimal";
import {
  DEFAULT_PRODUCT_LIST_QUERY,
  isDefaultProductListQuery,
  productQueryToSearchParams,
} from "@/features/inventory/utils/query";
import { ApiError, apiUrl } from "@/lib/api-client/client";

export function ProductList({ query }: { query: ProductListQuery }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState(query.search ?? "");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [importing, setImporting] = useState(false);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importFailed, setImportFailed] = useState(false);
  const products = useProductList(query);
  const pageCount = Math.max(
    1,
    Math.ceil((products.data?.meta.total ?? 0) / query.page_size),
  );

  function push(next: ProductListQuery) {
    router.replace(`/inventory?${productQueryToSearchParams(next)}`);
  }

  async function onDownloadSample() {
    setDownloadingSample(true);
    setImportMessage(null);
    setImportFailed(false);
    try {
      const file = await downloadProductImportSample();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file.blob);
      link.download = file.filename ?? "product-import-sample.csv";
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) {
      setImportFailed(true);
      setImportMessage(
        error instanceof ApiError ? error.message : "Could not download the import sample.",
      );
    } finally {
      setDownloadingSample(false);
    }
  }

  async function onImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }
    setImporting(true);
    setImportMessage(null);
    setImportFailed(false);
    try {
      const result = await importProducts(file);
      await queryClient.invalidateQueries({ queryKey: ["inventory", "products"] });
      const skipped = result.skipped_count ?? 0;
      setImportMessage(
        skipped > 0
          ? `Imported ${result.created_count} products. Skipped ${skipped} already in inventory.`
          : `Imported ${result.created_count} products.`,
      );
    } catch (error) {
      setImportFailed(true);
      setImportMessage(error instanceof ApiError ? error.message : "Spreadsheet import failed.");
    } finally {
      setImporting(false);
    }
  }

  useEffect(() => {
    setSearch(query.search ?? "");
  }, [query.search]);

  useEffect(() => {
    const term = debouncedSearch.trim();
    const current = (query.search ?? "").trim();
    if (term === current) {
      return;
    }
    push({ ...query, page: 1, search: term || undefined });
    // Only sync debounced typing into the URL; other query fields are read when this runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const searchSynced = debouncedSearch.trim() === (query.search ?? "").trim();
  const searchLoading = products.isFetching && searchSynced && search.trim().length > 0;
  const filtersAtDefault = isDefaultProductListQuery(query) && search.trim() === "";

  function resetFilters() {
    setSearch("");
    push(DEFAULT_PRODUCT_LIST_QUERY);
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
            <p className="text-sm text-muted-foreground">Products and current stock.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/inventory/capture" className={buttonVariants()}>
              <ScanLine />
              Read a bill
            </Link>
            <Button
              type="button"
              variant="outline"
              loading={downloadingSample}
              onClick={() => void onDownloadSample()}
            >
              <Download />
              Download sample
            </Button>
            <label
              className={cn(
                buttonVariants(),
                "cursor-pointer",
                importing && "pointer-events-none opacity-50",
              )}
              aria-busy={importing}
            >
              {importing ? <Spinner /> : <FileSpreadsheet />}
              Import
              <input
                type="file"
                accept=".xlsx,.csv,text/csv"
                className="sr-only"
                disabled={importing}
                onChange={onImport}
              />
            </label>
            <Link href="/inventory/reorder" className={buttonVariants()}>
              Reorder
            </Link>
            <Link href="/inventory/new" className={buttonVariants()}>
              <PackagePlus />
              Add product
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
          <SearchInput
            value={search}
            loading={searchLoading}
            onChange={(event) => setSearch(event.target.value)}
            onClear={() => setSearch("")}
            placeholder="Search name, SKU, or barcode"
            aria-label="Search products"
            className="w-full lg:w-80"
          />
          <select
            aria-label="Product status"
            value={query.status}
            onChange={(event) =>
              push({
                ...query,
                page: 1,
                status: event.target.value as ProductListQuery["status"],
              })
            }
            className="h-8 w-full shrink-0 rounded-none border border-input bg-card px-2 text-sm lg:w-36"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All</option>
          </select>
          <ResetFiltersButton onReset={resetFilters} disabled={filtersAtDefault} />
        </div>
      </div>
      {importMessage ? (
        <p className={importFailed ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {importMessage}
        </p>
      ) : null}

      {products.isPending && !products.data ? <TableSkeleton label="Loading products" /> : null}

      {products.isError ? (
        <div className="rounded-none border border-destructive/30 bg-card px-4 py-6 shadow-sm">
          <p className="text-sm font-medium">Could not load products</p>
          <p className="mt-1 text-sm text-muted-foreground">{products.error.message}</p>
          <Button className="mt-4" variant="outline" onClick={() => products.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}

      {products.data && products.data.data.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-none border border-dashed border-primary/30 bg-card px-6 py-16 text-center shadow-sm">
          <PackageOpen className="size-8 text-primary" />
          <p className="text-sm font-medium">No products found</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {query.search
              ? "No products match this search."
              : "Active products will appear here."}
          </p>
        </div>
      ) : null}

      {products.data && products.data.data.length > 0 ? (
        <div
          className="overflow-hidden rounded-none border border-border bg-card shadow-sm"
          aria-busy={products.isFetching}
        >
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/70 hover:bg-secondary/70">
                <TableHead>
                  <span className="inline-flex items-center gap-1.5">
                    <Package className="size-3.5 text-primary" />
                    Product
                  </span>
                </TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="size-3.5 text-primary" />
                    Category
                  </span>
                </TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">
                  <span className="inline-flex items-center gap-1.5">
                    <IndianRupee className="size-3.5 text-primary" />
                    Selling price
                  </span>
                </TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.data.data.map((product) => (
                <ProductRow key={product.id} product={product} />
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      {products.data ? (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">
            Page {products.data.meta.page} of {pageCount}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={query.page <= 1}
              onClick={() => push({ ...query, page: query.page - 1 })}
            >
              <ChevronLeft />
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={query.page >= pageCount}
              onClick={() => push({ ...query, page: query.page + 1 })}
            >
              Next
              <ChevronRight />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ProductRow({ product }: { product: Product }) {
  const lowStock =
    product.track_inventory &&
    decimalLessOrEqual(product.current_stock, product.low_stock_threshold);

  return (
    <TableRow className="relative cursor-pointer">
      <TableCell>
        <div className="flex items-center gap-3">
          {product.media[0] ? (
            // The API serves the file, so the browser requests that URL directly.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={apiUrl(product.media[0].url)}
              alt=""
              className="size-10 rounded-none object-cover shadow-sm ring-1 ring-border"
            />
          ) : (
            <span className="flex size-10 items-center justify-center rounded-none bg-secondary text-primary shadow-sm">
              <ImageOff className="size-4" />
            </span>
          )}
          <div className="min-w-0">
            <Link
              href={`/inventory/${product.id}`}
              className="font-medium after:absolute after:inset-0 after:content-['']"
            >
              {product.name}
            </Link>
            {product.note ? (
              <div className="flex max-w-xs items-center gap-1 truncate text-xs text-muted-foreground">
                <StickyNote className="size-3 shrink-0" />
                <span className="truncate">{product.note}</span>
              </div>
            ) : null}
            {product.tags.length > 0 ? (
              <div className="mt-1 flex flex-wrap gap-1">
                {product.tags.map((tag) => (
                  <Badge key={tag.id} variant="secondary">
                    <Tag />
                    {tag.name}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </TableCell>
      <TableCell>{product.sku}</TableCell>
      <TableCell>{product.category?.name ?? "—"}</TableCell>
      <TableCell className="text-right">
        <span>{formatDecimal(product.current_stock, 3)}</span>
        {product.unit ? (
          <span className="ml-1 text-muted-foreground">{product.unit.symbol}</span>
        ) : null}
        {lowStock ? (
          <Badge variant="destructive" className="ml-2">
            <TriangleAlert />
            Low
          </Badge>
        ) : null}
      </TableCell>
      <TableCell className="text-right font-medium text-primary">
        {formatDecimal(product.selling_price, 2)}
      </TableCell>
      <TableCell>
        <Badge variant={product.status === "active" ? "default" : "outline"}>
          {product.status === "active" ? <CircleCheck /> : <Archive />}
          {product.status === "active" ? "Active" : "Archived"}
        </Badge>
      </TableCell>
    </TableRow>
  );
}
