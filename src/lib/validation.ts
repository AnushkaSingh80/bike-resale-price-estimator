import { z } from "zod";
import {
  MAX_KM_DRIVEN,
  MAX_OWNERS,
  MIN_OWNERS,
  MIN_REGISTRATION_YEAR,
} from "./pricing/factors";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export function createEstimateRequestSchema(referenceYear: number) {
  return z.object({
    make: z.string().trim().min(1, "Make is required."),
    model: z.string().trim().min(1, "Model is required."),
    variant: z.string().trim().min(1, "Variant is required."),
    registrationYear: z
      .number({
        required_error: "Registration year is required.",
        invalid_type_error: "Registration year must be a number.",
      })
      .finite("Registration year must be a valid number.")
      .int("Registration year must be a whole year.")
      .min(
        MIN_REGISTRATION_YEAR,
        `Registration year must be ${MIN_REGISTRATION_YEAR} or later.`,
      )
      .max(referenceYear, `Registration year cannot be in the future (max ${referenceYear}).`),
    kmDriven: z
      .number({
        required_error: "KM driven is required.",
        invalid_type_error: "KM driven must be a number.",
      })
      .finite("KM driven must be a valid number.")
      .int("KM driven must be a whole number.")
      .min(0, "KM driven cannot be negative.")
      .max(
        MAX_KM_DRIVEN,
        `KM driven exceeds realistic maximum of ${MAX_KM_DRIVEN.toLocaleString("en-IN")} km.`,
      ),
    owners: z
      .number({
        required_error: "Number of owners is required.",
        invalid_type_error: "Number of owners must be a number.",
      })
      .finite("Number of owners must be a valid number.")
      .int("Number of owners must be a whole number.")
      .min(MIN_OWNERS, `Number of owners must be at least ${MIN_OWNERS}.`)
      .max(MAX_OWNERS, `Number of owners must be at most ${MAX_OWNERS}.`),
    condition: z.enum(["excellent", "good", "fair", "poor"], {
      errorMap: () => ({ message: "Select a valid condition: excellent, good, fair, or poor." }),
    }),
    serviceHistory: z.enum(["authorized", "local", "none"], {
      errorMap: () => ({ message: "Select a valid service history: authorized, local, or none." }),
    }),
    insuranceStatus: z.enum(["comprehensive", "third_party", "expired"], {
      errorMap: () => ({
        message: "Select a valid insurance status: comprehensive, third_party, or expired.",
      }),
    }),
    accidentHistory: z.enum(["none", "minor", "major"], {
      errorMap: () => ({ message: "Select a valid accident history: none, minor, or major." }),
    }),
  });
}

export function extractFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "body";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
