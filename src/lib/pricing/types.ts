export type BikeCondition = "excellent" | "good" | "fair" | "poor";
export type ServiceHistory = "authorized" | "local" | "none";
export type InsuranceStatus = "comprehensive" | "third_party" | "expired";
export type AccidentHistory = "none" | "minor" | "major";

export interface CatalogEntry {
  make: string;
  model: string;
  variant: string;
  /** Approximate assumed ex-showroom price in INR (not live market data). */
  basePrice: number;
  engineCc: number;
}

export interface CatalogModelGroup {
  model: string;
  variants: Array<{
    variant: string;
    basePrice: number;
    engineCc: number;
  }>;
}

export interface CatalogMakeGroup {
  make: string;
  models: CatalogModelGroup[];
}

export interface EstimateInput {
  make: string;
  model: string;
  variant: string;
  registrationYear: number;
  kmDriven: number;
  owners: number;
  condition: BikeCondition;
  serviceHistory: ServiceHistory;
  insuranceStatus: InsuranceStatus;
  accidentHistory: AccidentHistory;
}

export type AdjustmentCategory = "starter" | "additional" | "floor";

export interface PriceAdjustment {
  id: string;
  name: string;
  category: AdjustmentCategory;
  percent: number;
  rupeeImpact: number;
  reason: string;
}

export interface EstimateResult {
  input: EstimateInput;
  pricing: {
    currency: "INR";
    basePrice: number;
    fairMarketValue: number;
    dealerBuyingPrice: number;
    dealerSellingPrice: number;
    dealerBuyingDiscountPct: number;
    dealerSellingMarkupPct: number;
    dealerSpread: number;
    priceFloor: number;
    priceFloorApplied: boolean;
  };
  derivedMetrics: {
    referenceYear: number;
    bikeAgeYears: number;
    expectedKm: number;
    kmRatio: number;
  };
  adjustments: PriceAdjustment[];
  warnings: string[];
  meta: {
    modelType: "sequential-multiplicative";
    assumptionNote: string;
  };
}
