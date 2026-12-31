import { NextRequest, NextResponse } from "next/server";
import { SessionConfigError, getSessionUser } from "@/lib/auth";
import { findBikeVariant } from "@/lib/pricing/catalog";
import { estimateBikePrice } from "@/lib/pricing/engine";
import { getCurrentKolkataYear } from "@/lib/time";
import { createEstimateRequestSchema, extractFieldErrors } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let user;
  try {
    user = await getSessionUser();
  } catch (err) {
    if (err instanceof SessionConfigError) {
      return NextResponse.json(
        { error: { code: "CONFIG_ERROR", message: err.message } },
        { status: 500 },
      );
    }
    throw err;
  }
  if (!user) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required.",
        },
      },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 },
    );
  }

  const referenceYear = getCurrentKolkataYear();
  const schema = createEstimateRequestSchema(referenceYear);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Please fix the highlighted input errors.",
          fieldErrors: extractFieldErrors(parsed.error),
        },
      },
      { status: 400 },
    );
  }

  const entry = findBikeVariant(
    parsed.data.make,
    parsed.data.model,
    parsed.data.variant,
  );
  if (!entry) {
    return NextResponse.json(
      {
        error: {
          code: "UNKNOWN_VARIANT",
          message: `Unknown bike variant: ${parsed.data.make} ${parsed.data.model} (${parsed.data.variant}).`,
        },
      },
      { status: 404 },
    );
  }

  const result = estimateBikePrice(
    {
      ...parsed.data,
      make: entry.make,
      model: entry.model,
      variant: entry.variant,
    },
    entry.basePrice,
    { referenceYear },
  );

  return NextResponse.json(result, { status: 200 });
}
