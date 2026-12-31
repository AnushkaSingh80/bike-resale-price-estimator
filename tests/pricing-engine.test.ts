import { describe, expect, it } from "vitest";
import { findBikeVariant } from "@/lib/pricing/catalog";
import { estimateBikePrice } from "@/lib/pricing/engine";
import type { EstimateInput } from "@/lib/pricing/types";

const REF_YEAR = 2026;

const baseInput: EstimateInput = {
  make: "Royal Enfield",
  model: "Classic 350",
  variant: "Halcyon",
  registrationYear: 2022,
  kmDriven: 24000,
  owners: 1,
  condition: "good",
  serviceHistory: "authorized",
  insuranceStatus: "comprehensive",
  accidentHistory: "none",
};

describe("estimateBikePrice (referenceYear = 2026)", () => {
  it("matches the documented Classic 350 Halcyon worked example exactly", () => {
    const result = estimateBikePrice(baseInput, 205000, { referenceYear: REF_YEAR });

    expect(result.derivedMetrics).toEqual({
      referenceYear: 2026,
      bikeAgeYears: 4,
      expectedKm: 32000,
      kmRatio: 0.75,
    });

    expect(result.adjustments.map((a) => [a.id, a.percent, a.rupeeImpact])).toEqual([
      ["bike_age", -39, -79950],
      ["km_driven", 2, 2501],
      ["ownership", 0, 0],
      ["condition", 0, 0],
      ["service_history", 3, 3827],
      ["insurance_status", 2, 2628],
      ["accident_history", 0, 0],
    ]);

    expect(result.pricing).toMatchObject({
      basePrice: 205000,
      fairMarketValue: 134006,
      dealerBuyingPrice: 117900,
      dealerSellingPrice: 144700,
      dealerBuyingDiscountPct: 12,
      dealerSellingMarkupPct: 8,
      dealerSpread: 26800,
      priceFloor: 24600,
      priceFloorApplied: false,
    });

    const sum = result.adjustments.reduce((acc, a) => acc + a.rupeeImpact, 0);
    expect(result.pricing.basePrice + sum).toBe(result.pricing.fairMarketValue);
    expect(result.warnings).toEqual([]);
  });

  it("handles age 0 bikes without granting any low-KM bonus", () => {
    const kms = [0, 1000, 1800, 2399, 2400, 3600, 4200, 5400, 7500];
    const results = kms.map((kmDriven) =>
      estimateBikePrice(
        {
          ...baseInput,
          registrationYear: 2026,
          kmDriven,
          serviceHistory: "local",
          insuranceStatus: "third_party",
        },
        100000,
        { referenceYear: REF_YEAR },
      ),
    );

    expect(results[0].derivedMetrics.expectedKm).toBe(3000);
    expect(results[0].adjustments.find((a) => a.id === "bike_age")?.percent).toBe(-10);
    // All ratios < 0.8 (0, 1000, 1800, 2399) must get 0%
    for (const r of results.slice(0, 4)) {
      expect(r.adjustments.find((a) => a.id === "km_driven")?.percent).toBe(0);
    }
    // Price must never increase as KM increases at age 0
    for (let i = 1; i < results.length; i++) {
      expect(results[i].pricing.fairMarketValue).toBeLessThanOrEqual(
        results[i - 1].pricing.fairMarketValue,
      );
    }
    // High-usage penalty still applies
    expect(results.at(-1)?.adjustments.find((a) => a.id === "km_driven")?.percent).toBe(-15);
  });

  it("caps age depreciation at -82% for bikes older than 15 years and warns", () => {
    const result = estimateBikePrice(
      { ...baseInput, registrationYear: 2005, kmDriven: 80000 },
      100000,
      { referenceYear: REF_YEAR },
    );

    const age = result.adjustments.find((a) => a.id === "bike_age");
    expect(age?.percent).toBe(-82);
    expect(result.warnings.some((w) => w.includes("capped at -82%"))).toBe(true);
  });

  it("applies extended depreciation for ages 11 to 15", () => {
    const r12 = estimateBikePrice(
      { ...baseInput, registrationYear: 2014, kmDriven: 96000 },
      100000,
      { referenceYear: REF_YEAR },
    );
    const r15 = estimateBikePrice(
      { ...baseInput, registrationYear: 2011, kmDriven: 120000 },
      100000,
      { referenceYear: REF_YEAR },
    );

    expect(r12.adjustments.find((a) => a.id === "bike_age")?.percent).toBe(-72);
    expect(r15.adjustments.find((a) => a.id === "bike_age")?.percent).toBe(-79.5);
  });

  it("applies every KM band correctly", () => {
    const cases: Array<[number, number]> = [
      [10000, 4], // 10k / 32k = 0.31
      [24000, 2], // 0.75
      [32000, 0], // 1.00
      [48000, -5], // 1.50
      [64000, -10], // 2.00
      [90000, -15], // 2.81 (capped)
    ];

    for (const [kmDriven, expectedPct] of cases) {
      const result = estimateBikePrice(
        { ...baseInput, registrationYear: 2022, kmDriven },
        100000,
        { referenceYear: REF_YEAR },
      );
      expect(result.adjustments.find((a) => a.id === "km_driven")?.percent).toBe(
        expectedPct,
      );
    }
  });

  it("applies owner discounts and caps at 4+ owners", () => {
    const cases: Array<[number, number]> = [
      [1, 0],
      [2, -6],
      [3, -12],
      [4, -18],
      [6, -18],
    ];

    for (const [owners, expectedPct] of cases) {
      const result = estimateBikePrice({ ...baseInput, owners }, 100000, {
        referenceYear: REF_YEAR,
      });
      expect(result.adjustments.find((a) => a.id === "ownership")?.percent).toBe(
        expectedPct,
      );
    }
  });

  it("applies additional factors (condition, service, insurance, accident)", () => {
    const result = estimateBikePrice(
      {
        ...baseInput,
        condition: "poor",
        serviceHistory: "none",
        insuranceStatus: "expired",
        accidentHistory: "major",
      },
      150000,
      { referenceYear: REF_YEAR },
    );

    expect(result.adjustments.find((a) => a.id === "condition")?.percent).toBe(-22);
    expect(result.adjustments.find((a) => a.id === "service_history")?.percent).toBe(-5);
    expect(result.adjustments.find((a) => a.id === "insurance_status")?.percent).toBe(-4);
    expect(result.adjustments.find((a) => a.id === "accident_history")?.percent).toBe(-20);
  });

  it("applies the minimum resale floor and preserves the exact sum invariant", () => {
    const result = estimateBikePrice(
      {
        ...baseInput,
        make: "Hero",
        model: "Splendor Plus",
        variant: "Drum",
        registrationYear: 2000,
        kmDriven: 180000,
        owners: 5,
        condition: "poor",
        serviceHistory: "none",
        insuranceStatus: "expired",
        accidentHistory: "major",
      },
      77000,
      { referenceYear: REF_YEAR },
    );

    expect(result.pricing.priceFloor).toBe(9240);
    expect(result.pricing.priceFloorApplied).toBe(true);
    expect(result.pricing.fairMarketValue).toBe(9240);
    expect(result.pricing.dealerBuyingPrice).toBe(8100);
    expect(result.pricing.dealerSellingPrice).toBe(10000);
    expect(result.adjustments.at(-1)?.id).toBe("price_floor");

    const sum = result.adjustments.reduce((acc, a) => acc + a.rupeeImpact, 0);
    expect(result.pricing.basePrice + sum).toBe(result.pricing.fairMarketValue);
    expect(result.warnings.some((w) => w.includes("minimum resale floor"))).toBe(true);
  });

  it("flags low-KM and high-KM odometer anomalies", () => {
    const lowKm = estimateBikePrice(
      { ...baseInput, registrationYear: 2021, kmDriven: 200 },
      100000,
      { referenceYear: REF_YEAR },
    );
    expect(lowKm.warnings.some((w) => w.includes("odometer authenticity"))).toBe(true);

    const highAnnual = estimateBikePrice(
      { ...baseInput, registrationYear: 2025, kmDriven: 30000 },
      100000,
      { referenceYear: REF_YEAR },
    );
    expect(highAnnual.warnings.some((w) => w.includes("25,000 km/yr"))).toBe(true);

    const veryHighAge0 = estimateBikePrice(
      { ...baseInput, registrationYear: 2026, kmDriven: 35000 },
      100000,
      { referenceYear: REF_YEAR },
    );
    expect(veryHighAge0.warnings.some((w) => w.includes("current-year bike"))).toBe(true);
  });

  it("keeps spread invariant and guards invalid inputs directly", () => {
    const result = estimateBikePrice(baseInput, 205000, { referenceYear: REF_YEAR });
    expect(result.pricing.dealerBuyingPrice).toBeLessThan(result.pricing.fairMarketValue);
    expect(result.pricing.fairMarketValue).toBeLessThan(result.pricing.dealerSellingPrice);

    expect(() =>
      estimateBikePrice({ ...baseInput, registrationYear: 2027 }, 100000, {
        referenceYear: REF_YEAR,
      }),
    ).toThrow(/after 2026/);

    expect(() =>
      estimateBikePrice({ ...baseInput, kmDriven: 1200.5 }, 100000, {
        referenceYear: REF_YEAR,
      }),
    ).toThrow(/integer/);
  });

  it("finds known variants case-insensitively and returns undefined for unknown", () => {
    expect(findBikeVariant("royal enfield", "classic 350", "halcyon")?.basePrice).toBe(
      205000,
    );
    expect(findBikeVariant("Royal Enfield", "Classic 350", "Unknown Trim")).toBeUndefined();
  });
});
