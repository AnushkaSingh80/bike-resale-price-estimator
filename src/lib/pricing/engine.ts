import { ASSUMPTION_NOTE } from "./catalog";
import {
  ACCIDENT_ADJUSTMENTS,
  AGE_DEPRECIATION_TABLE,
  CONDITION_ADJUSTMENTS,
  DEALER_BUYING_DISCOUNT_PCT,
  DEALER_SELLING_MARKUP_PCT,
  EXPECTED_KM_AGE_ZERO,
  EXPECTED_KM_PER_YEAR,
  EXTRA_YEAR_DEPRECIATION_PCT,
  FOUR_PLUS_OWNER_PCT,
  INSURANCE_ADJUSTMENTS,
  KM_LOW_ANOMALY_AGE,
  KM_LOW_ANOMALY_THRESHOLD,
  KM_WARNING_ABSOLUTE,
  KM_WARNING_AGE_ZERO,
  KM_WARNING_PER_YEAR,
  MAX_AGE_DEPRECIATION_PCT,
  MAX_KM_DRIVEN,
  MAX_OWNERS,
  MIN_OWNERS,
  MIN_REGISTRATION_YEAR,
  OLD_BIKE_WARNING_AGE,
  OWNER_ADJUSTMENTS,
  PRICE_FLOOR_BASE_RATIO,
  PRICE_FLOOR_MIN_INR,
  SERVICE_HISTORY_ADJUSTMENTS,
} from "./factors";
import type { EstimateInput, EstimateResult, PriceAdjustment } from "./types";

export interface EstimateOptions {
  referenceYear: number;
}

function roundTo100(value: number): number {
  return Math.round(value / 100) * 100;
}

function getAgeAdjustment(
  registrationYear: number,
  referenceYear: number,
): { percent: number; age: number; capped: boolean; reason: string } {
  const age = referenceYear - registrationYear;

  if (age in AGE_DEPRECIATION_TABLE) {
    const percent = AGE_DEPRECIATION_TABLE[age];
    const reason =
      age === 0
        ? `Current-year bike (${registrationYear}) — initial drive-off depreciation.`
        : `${age} ${age === 1 ? "year" : "years"} old (${registrationYear} to ${referenceYear}) — stepped depreciation curve.`;
    return { percent, age, capped: false, reason };
  }

  if (age > OLD_BIKE_WARNING_AGE) {
    return {
      percent: MAX_AGE_DEPRECIATION_PCT,
      age,
      capped: true,
      reason: `${age} years old (${registrationYear} to ${referenceYear}) — age depreciation capped at ${MAX_AGE_DEPRECIATION_PCT}%.`,
    };
  }

  const raw = AGE_DEPRECIATION_TABLE[10] - (age - 10) * EXTRA_YEAR_DEPRECIATION_PCT;
  const percent = Math.max(MAX_AGE_DEPRECIATION_PCT, raw);
  return {
    percent,
    age,
    capped: false,
    reason: `${age} years old (${registrationYear} to ${referenceYear}) — extended depreciation beyond 10 years.`,
  };
}

function getKmAdjustment(
  kmDriven: number,
  age: number,
): { percent: number; expectedKm: number; kmRatio: number; reason: string } {
  const expectedKm = age === 0 ? EXPECTED_KM_AGE_ZERO : age * EXPECTED_KM_PER_YEAR;
  const kmRatio = Number((kmDriven / expectedKm).toFixed(2));
  const pctLabel = Math.round(kmRatio * 100);

  if (kmRatio < 0.5) {
    if (age === 0) {
      return {
        percent: 0,
        expectedKm,
        kmRatio,
        reason: `${kmDriven.toLocaleString("en-IN")} km on a current-year bike — no low-KM bonus applied at age 0.`,
      };
    }
    return {
      percent: 4,
      expectedKm,
      kmRatio,
      reason: `${kmDriven.toLocaleString("en-IN")} km vs. ${expectedKm.toLocaleString("en-IN")} km expected (${pctLabel}%) — lightly ridden bonus.`,
    };
  }

  if (kmRatio < 0.8) {
    if (age === 0) {
      return {
        percent: 0,
        expectedKm,
        kmRatio,
        reason: `${kmDriven.toLocaleString("en-IN")} km on a current-year bike — no low-KM bonus applied at age 0.`,
      };
    }
    return {
      percent: 2,
      expectedKm,
      kmRatio,
      reason: `${kmDriven.toLocaleString("en-IN")} km vs. ${expectedKm.toLocaleString("en-IN")} km expected (${pctLabel}%) — below-average usage.`,
    };
  }

  if (kmRatio <= 1.2) {
    return {
      percent: 0,
      expectedKm,
      kmRatio,
      reason: `${kmDriven.toLocaleString("en-IN")} km vs. ${expectedKm.toLocaleString("en-IN")} km expected (${pctLabel}%) — normal usage (baseline).`,
    };
  }

  if (kmRatio <= 1.6) {
    return {
      percent: -5,
      expectedKm,
      kmRatio,
      reason: `${kmDriven.toLocaleString("en-IN")} km vs. ${expectedKm.toLocaleString("en-IN")} km expected (${pctLabel}%) — moderately high usage.`,
    };
  }

  if (kmRatio <= 2.2) {
    return {
      percent: -10,
      expectedKm,
      kmRatio,
      reason: `${kmDriven.toLocaleString("en-IN")} km vs. ${expectedKm.toLocaleString("en-IN")} km expected (${pctLabel}%) — high usage.`,
    };
  }

  return {
    percent: -15,
    expectedKm,
    kmRatio,
    reason: `${kmDriven.toLocaleString("en-IN")} km vs. ${expectedKm.toLocaleString("en-IN")} km expected (${pctLabel}%) — very high usage (capped at -15%).`,
  };
}

function getOwnerAdjustment(owners: number): { percent: number; reason: string } {
  const known = OWNER_ADJUSTMENTS[owners];
  if (known) {
    return { percent: known.percent, reason: known.label };
  }
  return {
    percent: FOUR_PLUS_OWNER_PCT,
    reason: `${owners} owners (4+ bracket, capped at ${FOUR_PLUS_OWNER_PCT}%).`,
  };
}

/**
 * Pure, deterministic pricing engine using sequential multiplicative adjustments.
 * Guarantees: basePrice + sum(adjustments.rupeeImpact) === pricing.fairMarketValue.
 */
export function estimateBikePrice(
  input: EstimateInput,
  basePrice: number,
  options: EstimateOptions,
): EstimateResult {
  const { referenceYear } = options;

  if (!Number.isInteger(referenceYear)) {
    throw new Error("referenceYear must be an integer.");
  }
  if (!Number.isInteger(input.registrationYear)) {
    throw new Error("registrationYear must be an integer.");
  }
  if (input.registrationYear > referenceYear) {
    throw new Error(`Registration year cannot be after ${referenceYear}.`);
  }
  if (input.registrationYear < MIN_REGISTRATION_YEAR) {
    throw new Error(`Registration year must be ${MIN_REGISTRATION_YEAR} or later.`);
  }
  if (!Number.isInteger(input.kmDriven) || input.kmDriven < 0 || input.kmDriven > MAX_KM_DRIVEN) {
    throw new Error(`kmDriven must be an integer between 0 and ${MAX_KM_DRIVEN}.`);
  }
  if (!Number.isInteger(input.owners) || input.owners < MIN_OWNERS || input.owners > MAX_OWNERS) {
    throw new Error(`owners must be an integer between ${MIN_OWNERS} and ${MAX_OWNERS}.`);
  }
  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    throw new Error("basePrice must be a positive number.");
  }

  let runningValue = Math.round(basePrice);
  const startBasePrice = runningValue;
  const adjustments: PriceAdjustment[] = [];
  const warnings: string[] = [];

  const applyStep = (step: Omit<PriceAdjustment, "rupeeImpact">) => {
    const rupeeImpact = Math.round(runningValue * (step.percent / 100));
    runningValue += rupeeImpact;
    adjustments.push({ ...step, rupeeImpact });
  };

  // Starter factors
  const ageStep = getAgeAdjustment(input.registrationYear, referenceYear);
  applyStep({
    id: "bike_age",
    name: "Bike Age",
    category: "starter",
    percent: ageStep.percent,
    reason: ageStep.reason,
  });
  if (ageStep.capped) {
    warnings.push(
      `Bike is over ${OLD_BIKE_WARNING_AGE} years old; age depreciation is capped at ${MAX_AGE_DEPRECIATION_PCT}%.`,
    );
  }

  const kmStep = getKmAdjustment(input.kmDriven, ageStep.age);
  applyStep({
    id: "km_driven",
    name: "KM Driven",
    category: "starter",
    percent: kmStep.percent,
    reason: kmStep.reason,
  });

  if (input.kmDriven > KM_WARNING_ABSOLUTE) {
    warnings.push("Odometer exceeds 1,00,000 km — inspect engine wear closely.");
  } else if (ageStep.age === 0 && input.kmDriven > KM_WARNING_AGE_ZERO) {
    warnings.push("High mileage for a current-year bike — verify usage history.");
  } else if (ageStep.age >= 1 && input.kmDriven / ageStep.age > KM_WARNING_PER_YEAR) {
    warnings.push("Average annual usage exceeds 25,000 km/yr — likely commercial or heavy touring use.");
  }
  if (ageStep.age >= KM_LOW_ANOMALY_AGE && input.kmDriven < KM_LOW_ANOMALY_THRESHOLD) {
    warnings.push("Very low KM for bike age — verify odometer authenticity and storage condition.");
  }

  const ownerStep = getOwnerAdjustment(input.owners);
  applyStep({
    id: "ownership",
    name: "Ownership",
    category: "starter",
    percent: ownerStep.percent,
    reason: ownerStep.reason,
  });

  // Additional justified factors
  const condition = CONDITION_ADJUSTMENTS[input.condition];
  applyStep({
    id: "condition",
    name: "Overall Condition",
    category: "additional",
    percent: condition.percent,
    reason: condition.reason,
  });

  const service = SERVICE_HISTORY_ADJUSTMENTS[input.serviceHistory];
  applyStep({
    id: "service_history",
    name: "Service History",
    category: "additional",
    percent: service.percent,
    reason: service.reason,
  });

  const insurance = INSURANCE_ADJUSTMENTS[input.insuranceStatus];
  applyStep({
    id: "insurance_status",
    name: "Insurance Status",
    category: "additional",
    percent: insurance.percent,
    reason: insurance.reason,
  });

  const accident = ACCIDENT_ADJUSTMENTS[input.accidentHistory];
  applyStep({
    id: "accident_history",
    name: "Accident / Flood History",
    category: "additional",
    percent: accident.percent,
    reason: accident.reason,
  });

  // Minimum resale floor
  const priceFloor = Math.max(
    PRICE_FLOOR_MIN_INR,
    Math.round(startBasePrice * PRICE_FLOOR_BASE_RATIO),
  );
  let priceFloorApplied = false;

  if (runningValue < priceFloor) {
    const delta = priceFloor - runningValue;
    const pctVsCurrent =
      runningValue > 0 ? Number(((delta / runningValue) * 100).toFixed(1)) : 0;
    runningValue = priceFloor;
    priceFloorApplied = true;
    adjustments.push({
      id: "price_floor",
      name: "Minimum Resale Floor",
      category: "floor",
      percent: pctVsCurrent,
      rupeeImpact: delta,
      reason: `Raised to minimum resale floor (max of ₹${PRICE_FLOOR_MIN_INR.toLocaleString("en-IN")} or 12% of base price).`,
    });
    warnings.push(
      `Calculated value fell below the minimum resale floor of ₹${priceFloor.toLocaleString("en-IN")} and was clamped upward.`,
    );
  }

  const fairMarketValue = runningValue;
  const dealerBuyingPrice = roundTo100(
    fairMarketValue * (1 - DEALER_BUYING_DISCOUNT_PCT / 100),
  );
  const dealerSellingPrice = roundTo100(
    fairMarketValue * (1 + DEALER_SELLING_MARKUP_PCT / 100),
  );

  return {
    input,
    pricing: {
      currency: "INR",
      basePrice: startBasePrice,
      fairMarketValue,
      dealerBuyingPrice,
      dealerSellingPrice,
      dealerBuyingDiscountPct: DEALER_BUYING_DISCOUNT_PCT,
      dealerSellingMarkupPct: DEALER_SELLING_MARKUP_PCT,
      dealerSpread: dealerSellingPrice - dealerBuyingPrice,
      priceFloor,
      priceFloorApplied,
    },
    derivedMetrics: {
      referenceYear,
      bikeAgeYears: ageStep.age,
      expectedKm: kmStep.expectedKm,
      kmRatio: kmStep.kmRatio,
    },
    adjustments,
    warnings,
    meta: {
      modelType: "sequential-multiplicative",
      assumptionNote: ASSUMPTION_NOTE,
    },
  };
}
