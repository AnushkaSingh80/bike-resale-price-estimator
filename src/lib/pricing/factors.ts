import type {
  AccidentHistory,
  BikeCondition,
  InsuranceStatus,
  ServiceHistory,
} from "./types";

export const MIN_REGISTRATION_YEAR = 1985;
export const MAX_KM_DRIVEN = 300_000;
export const MIN_OWNERS = 1;
export const MAX_OWNERS = 10;

export const EXPECTED_KM_AGE_ZERO = 3_000;
export const EXPECTED_KM_PER_YEAR = 8_000;

/** Depreciation percentages by exact bike age (0..10 years). */
export const AGE_DEPRECIATION_TABLE: Record<number, number> = {
  0: -10,
  1: -18,
  2: -26,
  3: -33,
  4: -39,
  5: -45,
  6: -50,
  7: -55,
  8: -59,
  9: -63,
  10: -67,
};

export const EXTRA_YEAR_DEPRECIATION_PCT = 2.5;
export const MAX_AGE_DEPRECIATION_PCT = -82;
export const OLD_BIKE_WARNING_AGE = 15;

export const OWNER_ADJUSTMENTS: Record<number, { percent: number; label: string }> = {
  1: { percent: 0, label: "1st owner (baseline)" },
  2: { percent: -6, label: "2nd owner" },
  3: { percent: -12, label: "3rd owner" },
};
export const FOUR_PLUS_OWNER_PCT = -18;

export const CONDITION_ADJUSTMENTS: Record<
  BikeCondition,
  { percent: number; reason: string }
> = {
  excellent: {
    percent: 5,
    reason: "Excellent condition — clean panels, healthy tyres, battery, and engine.",
  },
  good: {
    percent: 0,
    reason: "Good condition — normal wear for age (baseline).",
  },
  fair: {
    percent: -10,
    reason: "Fair condition — visible wear or minor repairs likely needed.",
  },
  poor: {
    percent: -22,
    reason: "Poor condition — significant mechanical or cosmetic refurbishment needed.",
  },
};

export const SERVICE_HISTORY_ADJUSTMENTS: Record<
  ServiceHistory,
  { percent: number; reason: string }
> = {
  authorized: {
    percent: 3,
    reason: "Authorized service centre records reduce hidden maintenance risk.",
  },
  local: {
    percent: 0,
    reason: "Local workshop maintenance without brand records (baseline).",
  },
  none: {
    percent: -5,
    reason: "No service history — higher uncertainty for the buyer.",
  },
};

export const INSURANCE_ADJUSTMENTS: Record<
  InsuranceStatus,
  { percent: number; reason: string }
> = {
  comprehensive: {
    percent: 2,
    reason: "Active comprehensive cover saves renewal cost and signals upkeep.",
  },
  third_party: {
    percent: 0,
    reason: "Third-party cover meets legal minimum (baseline).",
  },
  expired: {
    percent: -4,
    reason: "Expired insurance requires immediate renewal and inspection.",
  },
};

export const ACCIDENT_ADJUSTMENTS: Record<
  AccidentHistory,
  { percent: number; reason: string }
> = {
  none: {
    percent: 0,
    reason: "No reported accident or flood damage (baseline).",
  },
  minor: {
    percent: -7,
    reason: "Minor repaired fall or cosmetic damage with intact chassis.",
  },
  major: {
    percent: -20,
    reason: "Major structural, engine, or flood damage severely lowers resale demand.",
  },
};

export const PRICE_FLOOR_MIN_INR = 8_000;
export const PRICE_FLOOR_BASE_RATIO = 0.12;

export const DEALER_BUYING_DISCOUNT_PCT = 12;
export const DEALER_SELLING_MARKUP_PCT = 8;

export const KM_WARNING_ABSOLUTE = 100_000;
export const KM_WARNING_PER_YEAR = 25_000;
export const KM_WARNING_AGE_ZERO = 30_000;
export const KM_LOW_ANOMALY_AGE = 3;
export const KM_LOW_ANOMALY_THRESHOLD = 500;
