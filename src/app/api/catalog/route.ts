import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ASSUMPTION_NOTE, getGroupedCatalog } from "@/lib/pricing/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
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
