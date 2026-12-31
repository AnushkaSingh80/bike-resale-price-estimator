import { formatINR, formatSignedINR } from "@/lib/format";
import type { EstimateResult } from "@/lib/pricing/types";

interface BreakdownTableProps {
  result: EstimateResult;
}

const CATEGORY_STYLES = {
  starter: "bg-slate-100 text-slate-700",
  additional: "bg-indigo-50 text-indigo-700",
  floor: "bg-amber-100 text-amber-800",
} as const;

const CATEGORY_LABELS = {
  starter: "Starter",
  additional: "Added",
  floor: "Floor",
} as const;

export function BreakdownTable({ result }: BreakdownTableProps) {
  const { pricing, adjustments } = result;
  const maxAbsImpact = Math.max(
    1,
    ...adjustments.map((item) => Math.abs(item.rupeeImpact)),
  );

  let running = pricing.basePrice;

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-6 py-4">
        <h3 className="text-base font-semibold text-slate-900">
          Price Breakdown
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Sequential multiplicative adjustments — each percentage applies to the
          running value from the previous step.
        </p>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-6 py-3">Factor</th>
              <th className="px-4 py-3 text-right">Percent</th>
              <th className="px-4 py-3 text-right">Impact</th>
              <th className="px-6 py-3 text-right">Running Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr className="bg-slate-50/40">
              <td className="px-6 py-3.5">
                <p className="font-medium text-slate-900">
                  Assumed Base Price
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Editable catalog assumption for {result.input.make}{" "}
                  {result.input.model} ({result.input.variant}).
                </p>
              </td>
              <td className="px-4 py-3.5 text-right text-slate-400">—</td>
              <td className="px-4 py-3.5 text-right text-slate-400">—</td>
              <td className="px-6 py-3.5 text-right font-semibold text-slate-900">
                {formatINR(pricing.basePrice)}
              </td>
            </tr>

            {adjustments.map((adj) => {
              running += adj.rupeeImpact;
              const widthPct = Math.round(
                (Math.abs(adj.rupeeImpact) / maxAbsImpact) * 100,
              );
              const impactClass =
                adj.rupeeImpact > 0
                  ? "text-emerald-700"
                  : adj.rupeeImpact < 0
                    ? "text-rose-700"
                    : "text-slate-500";
              const barClass =
                adj.rupeeImpact > 0
                  ? "bg-emerald-500"
                  : adj.rupeeImpact < 0
                    ? "bg-rose-500"
                    : "bg-slate-300";

              return (
                <tr key={adj.id} className="align-top">
                  <td className="px-6 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-slate-900">
                        {adj.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${CATEGORY_STYLES[adj.category]}`}
                      >
                        {CATEGORY_LABELS[adj.category]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{adj.reason}</p>
                    {adj.rupeeImpact !== 0 && (
                      <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${barClass}`}
                          style={{ width: `${Math.max(4, widthPct)}%` }}
                        />
                      </div>
                    )}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3.5 text-right font-medium ${impactClass}`}
                  >
                    {adj.percent > 0 ? `+${adj.percent}%` : `${adj.percent}%`}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3.5 text-right font-medium ${impactClass}`}
                  >
                    {formatSignedINR(adj.rupeeImpact)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-3.5 text-right font-medium text-slate-900">
                    {formatINR(running)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 bg-slate-50">
            <tr>
              <td
                colSpan={3}
                className="px-6 py-3.5 font-semibold text-slate-900"
              >
                Estimated Fair Market Value (FMV)
              </td>
              <td className="whitespace-nowrap px-6 py-3.5 text-right text-base font-bold text-indigo-900">
                {formatINR(pricing.fairMarketValue)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
