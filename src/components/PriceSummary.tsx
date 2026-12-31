import { formatINR } from "@/lib/format";
import type { EstimateResult } from "@/lib/pricing/types";

interface PriceSummaryProps {
  result: EstimateResult;
}

export function PriceSummary({ result }: PriceSummaryProps) {
  const { pricing, derivedMetrics, warnings, meta, input } = result;
  const rawBuying = Math.round(
    pricing.fairMarketValue * (1 - pricing.dealerBuyingDiscountPct / 100),
  );
  const rawSelling = Math.round(
    pricing.fairMarketValue * (1 + pricing.dealerSellingMarkupPct / 100),
  );

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {input.make} {input.model} · {input.variant}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              Estimated Valuation
            </h2>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
            Assumed base price: {formatINR(pricing.basePrice)}
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
            <p className="text-xs font-medium text-indigo-800">
              Fair Market Value (FMV)
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-indigo-950">
              {formatINR(pricing.fairMarketValue)}
            </p>
            <p className="mt-2 text-xs text-indigo-900/80">
              Exact sum of base price + all adjustments
              {pricing.priceFloorApplied ? " (floor applied)" : ""}.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="text-xs font-medium text-emerald-800">
              Dealer Buying Price
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-950">
              {formatINR(pricing.dealerBuyingPrice)}
            </p>
            <p className="mt-2 text-xs text-emerald-900/80">
              FMV − {pricing.dealerBuyingDiscountPct}% ({formatINR(rawBuying)}),
              rounded to nearest ₹100.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-700">
              Dealer Selling Price
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {formatINR(pricing.dealerSellingPrice)}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              FMV + {pricing.dealerSellingMarkupPct}% ({formatINR(rawSelling)}),
              rounded to nearest ₹100.
            </p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-slate-500">Bike Age</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {derivedMetrics.bikeAgeYears}{" "}
              {derivedMetrics.bikeAgeYears === 1 ? "yr" : "yrs"} (ref{" "}
              {derivedMetrics.referenceYear})
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Expected KM</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {derivedMetrics.expectedKm.toLocaleString("en-IN")} km (
              {Math.round(derivedMetrics.kmRatio * 100)}% used)
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Dealer Spread</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {formatINR(pricing.dealerSpread)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Price Floor</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {formatINR(pricing.priceFloor)}{" "}
              {pricing.priceFloorApplied ? "(active)" : "(unused)"}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-xs text-slate-500">{meta.assumptionNote}</p>
      </div>

      {warnings.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <p className="font-semibold">Notes &amp; edge-case warnings</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
