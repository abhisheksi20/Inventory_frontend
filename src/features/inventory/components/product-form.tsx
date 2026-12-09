"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Barcode,
  FolderPlus,
  Hash,
  ImagePlus,
  NotebookPen,
  PackagePlus,
  Ruler,
  StickyNote,
  Tag,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DragEvent, FormEvent, ReactNode, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createCategory,
  createProduct,
  createTag,
  updateProduct,
  uploadProductMedia,
} from "@/features/inventory/api/inventory.api";
import { useCategories, useTags, useUnits } from "@/features/inventory/api/inventory.queries";
import { useGstRates } from "@/features/billing/api/billing.queries";
import {
  createProductSchema,
  type CreateProductInput,
  type Product,
} from "@/features/inventory/schemas/product";
import { formatDecimal } from "@/features/inventory/utils/decimal";
import { ApiError, apiUrl } from "@/lib/api-client/client";

const fieldClass = "grid gap-1.5 text-sm";
const selectClass =
  "h-8 rounded-none border border-input bg-card px-2 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40";
const textAreaClass =
  "min-h-20 rounded-none border border-input bg-card px-2 py-1.5 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40";
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

type NamedItem = { id: string; name: string };
type SelectedImage = { file: File; preview: string };

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const categories = useCategories();
  const units = useUnits();
  const tags = useTags();
  const gstRates = useGstRates();
  const [gstRate, setGstRate] = useState(product?.gst_rate ?? "");
  const [error, setError] = useState<string | null>(null);
  const [trackInventory, setTrackInventory] = useState(product?.track_inventory ?? true);
  const [categoryId, setCategoryId] = useState(product?.category?.id ?? "");
  const [unitId, setUnitId] = useState(product?.unit?.id ?? "");
  const [categoryDraft, setCategoryDraft] = useState("");
  const [addedCategories, setAddedCategories] = useState<NamedItem[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [addedTags, setAddedTags] = useState<NamedItem[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(
    product?.tags.map((tag) => tag.id) ?? [],
  );
  const [files, setFiles] = useState<SelectedImage[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState<null | "category" | "tag">(null);

  const mutation = useMutation({
    mutationFn: async (input: { product: CreateProductInput; images: File[] }) => {
      const saved = product
        ? await updateProduct(product.id, input.product)
        : await createProduct(input.product);
      for (const image of input.images) {
        await uploadProductMedia(saved.id, image);
      }
      return saved;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["inventory", "products"] });
      router.push("/inventory");
    },
  });

  const categoryOptions = mergeItems(categories.data?.data ?? [], addedCategories);
  const tagOptions = mergeItems(tags.data?.data ?? [], addedTags);

  async function onAddCategory() {
    const name = categoryDraft.trim();
    if (!name) {
      setError("Enter a category name.");
      return;
    }
    setBusy("category");
    setError(null);
    try {
      const created = await createCategory(name);
      setAddedCategories((current) => mergeItems(current, [created]));
      setCategoryId(created.id);
      setCategoryDraft("");
      await queryClient.invalidateQueries({ queryKey: ["inventory", "categories"] });
    } catch (caught) {
      setError(messageFrom(caught, "Could not add the category."));
    } finally {
      setBusy(null);
    }
  }

  async function onAddTag() {
    const name = tagDraft.trim();
    if (!name) {
      setError("Enter a tag name.");
      return;
    }
    setBusy("tag");
    setError(null);
    try {
      const created = await createTag(name);
      setAddedTags((current) => mergeItems(current, [created]));
      setSelectedTagIds((current) =>
        current.includes(created.id) ? current : [...current, created.id],
      );
      setTagDraft("");
      await queryClient.invalidateQueries({ queryKey: ["inventory", "tags"] });
    } catch (caught) {
      setError(messageFrom(caught, "Could not add the tag."));
    } finally {
      setBusy(null);
    }
  }

  function addFiles(picked: File[]) {
    const existingCount = (product?.media.length ?? 0) + files.length;
    if (picked.length === 0) {
      return;
    }
    if (existingCount + picked.length > 5) {
      setError("Choose at most 5 images.");
      return;
    }
    if (picked.some((file) => file.type !== "" && !allowedTypes.includes(file.type))) {
      setError("Images must be JPEG, PNG, or WebP.");
      return;
    }
    setError(null);
    setFiles((current) => [
      ...current,
      ...picked.map((file) => ({ file, preview: URL.createObjectURL(file) })),
    ]);
  }

  function onFiles(event: FormEvent<HTMLInputElement>) {
    addFiles(Array.from(event.currentTarget.files ?? []));
    event.currentTarget.value = "";
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragOver(false);
    addFiles(Array.from(event.dataTransfer.files));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = createProductSchema.safeParse({
      name: String(form.get("name") ?? ""),
      sku: String(form.get("sku") ?? ""),
      barcode: emptyToNull(form.get("barcode")),
      description: emptyToNull(form.get("description")),
      note: emptyToNull(form.get("note")),
      category_id: categoryId || null,
      unit_id: emptyToNull(form.get("unit_id")),
      purchase_price: String(form.get("purchase_price") ?? ""),
      selling_price: String(form.get("selling_price") ?? ""),
      opening_stock: String(form.get("opening_stock") ?? ""),
      low_stock_threshold: String(form.get("low_stock_threshold") ?? ""),
      track_inventory: trackInventory,
      tag_ids: selectedTagIds,
      hsn_code: emptyToNull(form.get("hsn_code")),
      gst_rate: gstRate || null,
    });
    if (!parsed.success) {
      setError("Check the product fields and try again.");
      return;
    }
    setError(null);
    mutation.mutate({ product: parsed.data, images: files.map((item) => item.file) });
  }

  function toggleTag(id: string) {
    setSelectedTagIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  const message =
    error ??
    (mutation.error instanceof ApiError
      ? mutation.error.message
      : mutation.error
        ? "Could not save the product."
        : null);

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto flex w-full max-w-6xl flex-col gap-5 rounded-none border border-border bg-card p-6 shadow-md"
    >
      <Link
        href="/inventory"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary"
      >
        <ArrowLeft className="size-4" />
        Back
      </Link>
      <div className="flex items-start gap-3">
        <span className="flex size-10 items-center justify-center rounded-none bg-primary text-primary-foreground shadow-md shadow-primary/30">
          <PackagePlus className="size-5" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {product ? "Edit product" : "Add product"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {product
              ? "Current stock moves with a change to opening stock."
              : "Opening stock is stored with the product. Tracked products also record an opening movement."}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
      <label className={fieldClass}>
        <FieldLabel icon={<NotebookPen className="size-3.5" />}>Name</FieldLabel>
        <Input name="name" required maxLength={200} defaultValue={product?.name ?? ""} />
      </label>
      <label className={fieldClass}>
        <FieldLabel icon={<Hash className="size-3.5" />}>SKU</FieldLabel>
        <Input name="sku" required maxLength={64} defaultValue={product?.sku ?? ""} />
      </label>
      <label className={fieldClass}>
        <FieldLabel icon={<Barcode className="size-3.5" />}>Barcode</FieldLabel>
        <Input name="barcode" maxLength={64} defaultValue={product?.barcode ?? ""} />
      </label>
      <label className={fieldClass}>
        <FieldLabel icon={<NotebookPen className="size-3.5" />}>Description</FieldLabel>
        <textarea
          name="description"
          maxLength={4000}
          className={textAreaClass}
          defaultValue={product?.description ?? ""}
        />
      </label>
      <label className={fieldClass}>
        <FieldLabel icon={<StickyNote className="size-3.5" />}>Note</FieldLabel>
        <textarea
          name="note"
          maxLength={4000}
          className={textAreaClass}
          defaultValue={product?.note ?? ""}
        />
      </label>
        </div>
        <div className="flex flex-col gap-5">

      <div className="grid gap-2">
        <label className={fieldClass}>
          <FieldLabel icon={<FolderPlus className="size-3.5" />}>Category</FieldLabel>
          <select
            aria-label="Category"
            className={selectClass}
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">None</option>
            {categoryOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <Input
            aria-label="New category"
            value={categoryDraft}
            maxLength={120}
            onChange={(event) => setCategoryDraft(event.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            loading={busy === "category"}
            disabled={busy !== null}
            onClick={onAddCategory}
          >
            <FolderPlus />
            Add category
          </Button>
        </div>
      </div>

      <div className="grid gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium">
          <Tag className="size-3.5 text-primary" />
          Tags
        </span>
        <div className="flex flex-wrap gap-2">
          {tagOptions.map((tag) => (
            <button
              key={tag.id}
              type="button"
              aria-pressed={selectedTagIds.includes(tag.id)}
              className={
                selectedTagIds.includes(tag.id)
                  ? "inline-flex items-center gap-1 rounded-none border border-primary bg-primary px-2.5 py-1 text-xs text-primary-foreground shadow-sm"
                  : "inline-flex w-fit items-center gap-1 rounded-none border border-foreground bg-card px-2.5 py-1 text-xs transition-colors hover:border-brand-blue hover:text-brand-blue"
              }
              onClick={() => toggleTag(tag.id)}
            >
              <Tag className="size-3" />
              {tag.name}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            aria-label="New tag"
            value={tagDraft}
            maxLength={40}
            onChange={(event) => setTagDraft(event.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            loading={busy === "tag"}
            disabled={busy !== null}
            onClick={onAddTag}
          >
            <Tag />
            Add tag
          </Button>
        </div>
      </div>

      <label className={fieldClass}>
        <FieldLabel icon={<Ruler className="size-3.5" />}>Unit</FieldLabel>
        <select
          name="unit_id"
          className={selectClass}
          value={unitId}
          onChange={(event) => setUnitId(event.target.value)}
        >
          <option value="">None</option>
          {units.data?.data.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.name} ({unit.symbol})
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className={fieldClass}>
          <FieldLabel icon={<Hash className="size-3.5" />}>HSN</FieldLabel>
          <Input
            name="hsn_code"
            inputMode="numeric"
            maxLength={8}
            defaultValue={product?.hsn_code ?? ""}
            placeholder="4, 6, or 8 digits"
          />
        </label>
        <label className={fieldClass}>
          GST rate
          <select
            className={selectClass}
            value={gstRate}
            onChange={(event) => setGstRate(event.target.value)}
          >
            <option value="">None</option>
            {gstRate &&
            !(gstRates.data?.data ?? []).some((rate) => rate.percent === gstRate) ? (
              <option value={gstRate}>{gstRate}%</option>
            ) : null}
            {(gstRates.data?.data ?? []).map((rate) => (
              <option key={rate.id} value={rate.percent}>
                {rate.percent}%
              </option>
            ))}
          </select>
        </label>
        <label className={fieldClass}>
          Purchase price
          <Input
            name="purchase_price"
            inputMode="decimal"
            required
            defaultValue={product?.purchase_price ?? "0"}
          />
        </label>
        <label className={fieldClass}>
          Selling price
          <Input
            name="selling_price"
            inputMode="decimal"
            required
            defaultValue={product?.selling_price ?? "0"}
          />
        </label>
        <label className={fieldClass}>
          Opening stock
          <Input
            name="opening_stock"
            inputMode="decimal"
            required
            defaultValue={product?.opening_stock ?? "0"}
          />
        </label>
        <label className={fieldClass}>
          Low stock threshold
          <Input
            name="low_stock_threshold"
            inputMode="decimal"
            required
            defaultValue={product?.low_stock_threshold ?? "0"}
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={trackInventory}
          onChange={(event) => setTrackInventory(event.target.checked)}
        />
        Track inventory
      </label>

      {product ? (
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <p>
            Current stock{" "}
            <span className="font-medium">
              {formatDecimal(product.current_stock, 3)}
              {product.unit ? ` ${product.unit.symbol}` : ""}
            </span>
          </p>
          <p>
            Status <span className="font-medium capitalize">{product.status}</span>
          </p>
        </div>
      ) : null}

      <div className="grid gap-3">
        <FieldLabel icon={<ImagePlus className="size-3.5" />}>Images</FieldLabel>
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={
            dragOver
              ? "flex cursor-pointer flex-col items-center gap-2 rounded-none border border-dashed border-foreground bg-secondary px-4 py-8 text-center"
              : "flex cursor-pointer flex-col items-center gap-2 rounded-none border border-dashed border-border bg-background px-4 py-8 text-center"
          }
        >
          <span className="flex size-10 items-center justify-center rounded-none border border-border bg-card text-foreground">
            <ImagePlus className="size-5" />
          </span>
          <span className="text-sm font-medium">Drop images here</span>
          <span className="text-xs text-muted-foreground">
            or click to browse. JPEG, PNG, or WebP, up to 5 MB. Five images at most.
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            onChange={onFiles}
          />
        </label>
        {product && product.media.length > 0 ? (
          <span className="flex flex-wrap gap-2">
            {product.media.map((item) => (
              // The API serves the file, so the browser requests that URL directly.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={item.id}
                src={apiUrl(item.url)}
                alt=""
                className="size-16 rounded-none object-cover ring-1 ring-border"
              />
            ))}
          </span>
        ) : null}
        {files.length > 0 ? (
          <span className="flex flex-wrap gap-2">
            {files.map((item) => (
              <span key={item.preview} className="relative">
                {/* Local preview of a file that has not been uploaded yet. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.preview}
                  alt=""
                  className="size-16 rounded-none object-cover ring-1 ring-border"
                />
                <button
                  type="button"
                  aria-label={`Remove ${item.file.name}`}
                  className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-none border border-border bg-card"
                  onClick={() => {
                    URL.revokeObjectURL(item.preview);
                    setFiles((current) => current.filter((image) => image !== item));
                  }}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </span>
        ) : null}
      </div>
        </div>
      </div>

      {message ? <p className="text-sm text-destructive">{message}</p> : null}

      <div className="flex gap-2">
        <Button type="submit" loading={mutation.isPending} disabled={busy !== null}>
          <PackagePlus />
          {product ? "Save changes" : "Save product"}
        </Button>
        <Link href="/inventory" className={buttonVariants({ variant: "outline" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}

function FieldLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-medium">
      <span className="text-primary">{icon}</span>
      {children}
    </span>
  );
}

function mergeItems(current: NamedItem[], extra: NamedItem[]): NamedItem[] {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const item of extra) {
    byId.set(item.id, item);
  }
  return [...byId.values()];
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const cleaned = value.trim();
  return cleaned || null;
}

function messageFrom(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}
