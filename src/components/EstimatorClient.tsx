"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BreakdownTable } from "./BreakdownTable";
import { PriceSummary } from "./PriceSummary";
import { formatINR } from "@/lib/format";
import {
  MAX_KM_DRIVEN,
  MAX_OWNERS,
  MIN_OWNERS,
  MIN_REGISTRATION_YEAR,
} from "@/lib/pricing/factors";
import type {
  AccidentHistory,
  BikeCondition,
  CatalogMakeGroup,
  EstimateResult,
  InsuranceStatus,
  ServiceHistory,
} from "@/lib/pricing/types";

interface EstimatorClientProps {
  user: { email: string; name: string };
  catalog: CatalogMakeGroup[];
  assumptionNote: string;
  referenceYear: number;
}

export function EstimatorClient({
  user,
  catalog,
  assumptionNote,
  referenceYear,
}: EstimatorClientProps) {
  const router = useRouter();
  const defaultMakeGroup =
    catalog.find((item) => item.make === "Royal Enfield") ?? catalog[0];
  const defaultModelGroup =
    defaultMakeGroup.models.find((m) => m.model === "Classic 350") ??
    defaultMakeGroup.models[0];
  const defaultVariant =
    defaultModelGroup.variants.find((v) => v.variant === "Halcyon") ??
    defaultModelGroup.variants[0];

  const [make, setMake] = useState(defaultMakeGroup.make);
  const [model, setModel] = useState(defaultModelGroup.model);
  const [variant, setVariant] = useState(defaultVariant.variant);
  const [registrationYear, setRegistrationYear] = useState(
    String(Math.max(MIN_REGISTRATION_YEAR, referenceYear - 4)),
  );
  const [kmDriven, setKmDriven] = useState("24000");
  const [owners, setOwners] = useState("1");
  const [condition, setCondition] = useState<BikeCondition>("good");
  const [serviceHistory, setServiceHistory] =
    useState<ServiceHistory>("authorized");
  const [insuranceStatus, setInsuranceStatus] =
    useState<InsuranceStatus>("comprehensive");
  const [accidentHistory, setAccidentHistory] =
    useState<AccidentHistory>("none");

  const [result, setResult] = useState<EstimateResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const selectedMake = useMemo(
    () => catalog.find((c) => c.make === make) ?? catalog[0],
    [catalog, make],
  );
  const selectedModel = useMemo(
    () =>
      selectedMake.models.find((m) => m.model === model) ??
      selectedMake.models[0],
    [selectedMake, model],
  );
  const selectedVariant = useMemo(
    () =>
      selectedModel.variants.find((v) => v.variant === variant) ??
      selectedModel.variants[0],
    [selectedModel, variant],
  );

  function handleMakeChange(nextMake: string) {
    const group = catalog.find((c) => c.make === nextMake);
    if (!group) return;
    setMake(group.make);
    setModel(group.models[0].model);
    setVariant(group.models[0].variants[0].variant);
  }

  function handleModelChange(nextModel: string) {
    const mod = selectedMake.models.find((m) => m.model === nextModel);
    if (!mod) return;
    setModel(mod.model);
    setVariant(mod.variants[0].variant);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsedYear = registrationYear.trim() === "" ? NaN : Number(registrationYear);
    const parsedKm = kmDriven.trim() === "" ? NaN : Number(kmDriven);
    const parsedOwners = owners.trim() === "" ? NaN : Number(owners);

    const localErrors: Record<string, string> = {};
    if (!Number.isInteger(parsedYear)) {
      localErrors.registrationYear = "Enter a whole registration year.";
    }
    if (!Number.isInteger(parsedKm)) {
      localErrors.kmDriven = "Enter a whole number for KM driven.";
    }
    if (!Number.isInteger(parsedOwners)) {
      localErrors.owners = "Enter a whole number of owners.";
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setFormError("Please fix the highlighted input errors.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          make,
          model,
          variant,
          registrationYear: parsedYear,
          kmDriven: parsedKm,
          owners: parsedOwners,
          condition,
          serviceHistory,
          insuranceStatus,
          accidentHistory,
        }),
      });

      const data = await response.json();
      if (response.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setFormError(data?.error?.message || "Could not calculate estimate.");
        setFieldErrors(data?.error?.fieldErrors || {});
        setResult(null);
        return;
      }

      setResult(data as EstimateResult);
    } catch {
      setFormError("Network error while calling /api/estimate.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Used Bike Price Estimator
            </h1>
            <p className="text-xs text-slate-500">
              Explainable rule-based valuation · Reference year {referenceYear} (IST)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-600 sm:inline">
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Assumption notice:</strong> {assumptionNote}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="h-fit min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Bike Details
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Core fields from the assignment plus 4 justified condition factors.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="make"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Make
                </label>
                <select
                  id="make"
                  value={make}
                  onChange={(e) => handleMakeChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                >
                  {catalog.map((group) => (
                    <option key={group.make} value={group.make}>
                      {group.make}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="model"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Model
                </label>
                <select
                  id="model"
                  value={model}
                  onChange={(e) => handleModelChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                >
                  {selectedMake.models.map((mod) => (
                    <option key={mod.model} value={mod.model}>
                      {mod.model}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="variant"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Variant
                </label>
                <select
                  id="variant"
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                >
                  {selectedModel.variants.map((v) => (
                    <option key={v.variant} value={v.variant}>
                      {v.variant}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="-mt-2 text-xs text-slate-500">
              Assumed base price:{" "}
              <span className="font-semibold text-slate-700">
                {formatINR(selectedVariant.basePrice)}
              </span>{" "}
              ({selectedVariant.engineCc} cc)
            </p>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="registrationYear"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Reg. Year
                </label>
                <input
                  id="registrationYear"
                  type="number"
                  step={1}
                  min={MIN_REGISTRATION_YEAR}
                  max={referenceYear}
                  aria-invalid={Boolean(fieldErrors.registrationYear)}
                  value={registrationYear}
                  onChange={(e) => setRegistrationYear(e.target.value)}
                  className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    fieldErrors.registrationYear
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
                  }`}
                />
                {fieldErrors.registrationYear && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.registrationYear}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="kmDriven"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  KM Driven
                </label>
                <input
                  id="kmDriven"
                  type="number"
                  step={1}
                  min={0}
                  max={MAX_KM_DRIVEN}
                  aria-invalid={Boolean(fieldErrors.kmDriven)}
                  value={kmDriven}
                  onChange={(e) => setKmDriven(e.target.value)}
                  className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    fieldErrors.kmDriven
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
                  }`}
                />
                {fieldErrors.kmDriven && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.kmDriven}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="owners"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Owners
                </label>
                <input
                  id="owners"
                  type="number"
                  step={1}
                  min={MIN_OWNERS}
                  max={MAX_OWNERS}
                  aria-invalid={Boolean(fieldErrors.owners)}
                  value={owners}
                  onChange={(e) => setOwners(e.target.value)}
                  className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    fieldErrors.owners
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
                  }`}
                />
                {fieldErrors.owners && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.owners}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Additional Factors
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="condition"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Overall Condition
                  </label>
                  <select
                    id="condition"
                    value={condition}
                    onChange={(e) =>
                      setCondition(e.target.value as BikeCondition)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="excellent">Excellent (+5%)</option>
                    <option value="good">Good (0%)</option>
                    <option value="fair">Fair (-10%)</option>
                    <option value="poor">Poor (-22%)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="serviceHistory"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Service History
                  </label>
                  <select
                    id="serviceHistory"
                    value={serviceHistory}
                    onChange={(e) =>
                      setServiceHistory(e.target.value as ServiceHistory)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="authorized">Authorized (+3%)</option>
                    <option value="local">Local workshop (0%)</option>
                    <option value="none">None (-5%)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="insuranceStatus"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Insurance Status
                  </label>
                  <select
                    id="insuranceStatus"
                    value={insuranceStatus}
                    onChange={(e) =>
                      setInsuranceStatus(e.target.value as InsuranceStatus)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="comprehensive">Comprehensive (+2%)</option>
                    <option value="third_party">Third-party (0%)</option>
                    <option value="expired">Expired (-4%)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="accidentHistory"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Accident / Flood History
                  </label>
                  <select
                    id="accidentHistory"
                    value={accidentHistory}
                    onChange={(e) =>
                      setAccidentHistory(e.target.value as AccidentHistory)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="none">None (0%)</option>
                    <option value="minor">Minor (-7%)</option>
                    <option value="major">Major (-20%)</option>
                  </select>
                </div>
              </div>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Calculating..." : "Estimate Price"}
            </button>
          </form>

          <div className="min-w-0 space-y-6 lg:col-span-7">
            {result ? (
              <>
                <PriceSummary result={result} />
                <BreakdownTable result={result} />
              </>
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-base font-medium text-slate-800">
                  Ready to estimate
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Choose a bike and click <strong>Estimate Price</strong> to view
                  the fair market value, dealer buying/selling prices, and full
                  factor-by-factor breakdown.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
