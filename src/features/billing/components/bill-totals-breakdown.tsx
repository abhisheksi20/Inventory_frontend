import { Spinner } from "@/components/ui/spinner";
import type { Bill, BillPreview } from "@/features/billing/schemas/billing";
import { formatDecimal } from "@/features/inventory/utils/decimal";

type BillTotalsBreakdownProps = {
  interstate: boolean;
  subtotal: string;
  cgst_total: string;
  sgst_total: string;
  igst_total: string;
  tax_total: string;
  round_off: string;
  grand_total: string;
  tax_summary: BillPreview["tax_summary"];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
};

function money(value: string) {
  return formatDecimal(value, 2);
}

export function BillTotalsBreakdown({
  interstate,
  subtotal,
  cgst_total,
  sgst_total,
  igst_total,
  tax_total,
  round_off,
  grand_total,
  tax_summary,
  loading = false,
  error = null,
  emptyMessage = "Add products to see tax and total calculations.",
}: BillTotalsBreakdownProps) {
  const hasLines = tax_summary.length > 0 || Number(subtotal) !== 0;

  return (
    <div
      className="grid min-h-[12rem] gap-4 rounded-none border border-foreground/15 bg-white p-4"
      aria-busy={loading}
    >
      {loading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden />
          Calculating totals
        </p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {!hasLines && !loading ? (
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      ) : null}
      {hasLines ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead>
                <tr className="border-b border-foreground/15 text-xs text-brand-blue">
                  <th className="py-2 pr-3 font-semibold">GST %</th>
                  <th className="py-2 pr-3 font-semibold text-right">Taxable</th>
                  {interstate ? (
                    <th className="py-2 font-semibold text-right">IGST</th>
                  ) : (
                    <>
                      <th className="py-2 pr-3 font-semibold text-right">CGST</th>
                      <th className="py-2 font-semibold text-right">SGST</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {tax_summary.map((row) => (
                  <tr key={row.gst_percent} className="border-b border-foreground/10">
                    <td className="py-2 pr-3">{money(row.gst_percent)}%</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{money(row.taxable)}</td>
                    {interstate ? (
                      <td className="py-2 text-right tabular-nums">{money(row.igst)}</td>
                    ) : (
                      <>
                        <td className="py-2 pr-3 text-right tabular-nums">{money(row.cgst)}</td>
                        <td className="py-2 text-right tabular-nums">{money(row.sgst)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="grid gap-2 border border-foreground/15 bg-white px-4 py-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Taxable amount</dt>
              <dd className="tabular-nums font-medium">{money(subtotal)}</dd>
            </div>
            {interstate ? (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">IGST</dt>
                <dd className="tabular-nums">{money(igst_total)}</dd>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">CGST</dt>
                  <dd className="tabular-nums">{money(cgst_total)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">SGST</dt>
                  <dd className="tabular-nums">{money(sgst_total)}</dd>
                </div>
              </>
            )}
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Total tax</dt>
              <dd className="tabular-nums">{money(tax_total)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Round off</dt>
              <dd className="tabular-nums">{money(round_off)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-foreground/10 pt-2 text-base">
              <dt className="font-semibold">Grand total</dt>
              <dd className="tabular-nums font-semibold">{money(grand_total)}</dd>
            </div>
          </dl>
          <p className="text-xs text-muted-foreground">
            {interstate
              ? "Inter-state supply: tax is shown as IGST."
              : "Intra-state supply: tax is split into CGST and SGST."}
          </p>
        </>
      ) : null}
    </div>
  );
}

const zero = "0";

export function billPreviewFromBill(bill: Bill): Omit<BillTotalsBreakdownProps, "loading" | "error" | "emptyMessage"> {
  const grouped = new Map<
    string,
    { gst_percent: string; taxable: number; cgst: number; sgst: number; igst: number }
  >();
  let cgst_total = 0;
  let sgst_total = 0;
  let igst_total = 0;
  for (const line of bill.lines) {
    const key = line.gst_percent;
    const bucket = grouped.get(key) ?? {
      gst_percent: key,
      taxable: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
    };
    bucket.taxable += Number(line.taxable);
    bucket.cgst += Number(line.cgst);
    bucket.sgst += Number(line.sgst);
    bucket.igst += Number(line.igst);
    grouped.set(key, bucket);
    cgst_total += Number(line.cgst);
    sgst_total += Number(line.sgst);
    igst_total += Number(line.igst);
  }
  const interstate =
    bill.customer_state.trim().length > 0 &&
    bill.seller_state.trim().toLowerCase() !== bill.customer_state.trim().toLowerCase();
  return {
    interstate,
    subtotal: bill.subtotal,
    cgst_total: String(cgst_total),
    sgst_total: String(sgst_total),
    igst_total: String(igst_total),
    tax_total: bill.tax_total,
    round_off: bill.round_off,
    grand_total: bill.grand_total,
    tax_summary: [...grouped.values()]
      .sort((a, b) => Number(a.gst_percent) - Number(b.gst_percent))
      .map((row) => ({
        gst_percent: row.gst_percent,
        taxable: String(row.taxable),
        cgst: String(row.cgst),
        sgst: String(row.sgst),
        igst: String(row.igst),
      })),
  };
}

export const emptyBillPreview: Omit<
  BillTotalsBreakdownProps,
  "loading" | "error" | "emptyMessage"
> = {
  interstate: false,
  subtotal: zero,
  cgst_total: zero,
  sgst_total: zero,
  igst_total: zero,
  tax_total: zero,
  round_off: zero,
  grand_total: zero,
  tax_summary: [],
};