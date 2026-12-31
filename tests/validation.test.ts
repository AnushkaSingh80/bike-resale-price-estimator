import { describe, expect, it } from "vitest";
import { createEstimateRequestSchema, extractFieldErrors } from "@/lib/validation";

const REF_YEAR = 2026;
const schema = createEstimateRequestSchema(REF_YEAR);

const validPayload = {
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

describe("estimate request validation (referenceYear = 2026)", () => {
  it("accepts a valid integer payload", () => {
    const parsed = schema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
  });

  it("rejects future registration years", () => {
    const parsed = schema.safeParse({ ...validPayload, registrationYear: 2027 });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(extractFieldErrors(parsed.error).registrationYear).toMatch(/future/i);
    }
  });

  it("rejects registration years before 1985 and fractional years", () => {
    expect(schema.safeParse({ ...validPayload, registrationYear: 1980 }).success).toBe(
      false,
    );
    expect(schema.safeParse({ ...validPayload, registrationYear: 2022.5 }).success).toBe(
      false,
    );
  });

  it("rejects negative, fractional, and unrealistic KM values", () => {
    expect(schema.safeParse({ ...validPayload, kmDriven: -10 }).success).toBe(false);
    expect(schema.safeParse({ ...validPayload, kmDriven: 1234.5 }).success).toBe(false);
    expect(schema.safeParse({ ...validPayload, kmDriven: 350000 }).success).toBe(false);
  });

  it("rejects invalid owner counts and unknown enum values", () => {
    expect(schema.safeParse({ ...validPayload, owners: 0 }).success).toBe(false);
    expect(schema.safeParse({ ...validPayload, owners: 11 }).success).toBe(false);
    expect(schema.safeParse({ ...validPayload, owners: 1.5 }).success).toBe(false);
    expect(schema.safeParse({ ...validPayload, condition: "mint" }).success).toBe(false);
    expect(schema.safeParse({ ...validPayload, insuranceStatus: "none" }).success).toBe(
      false,
    );
  });
});
