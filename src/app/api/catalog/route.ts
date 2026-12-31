import { NextResponse } from "next/server";
import { SessionConfigError, getSessionUser } from "@/lib/auth";
import { ASSUMPTION_NOTE, getGroupedCatalog } from "@/lib/pricing/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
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

  return NextResponse.json(
    {
      assumptionNote: ASSUMPTION_NOTE,
      bikes: getGroupedCatalog(),
    },
    { status: 200 },
  );
}
