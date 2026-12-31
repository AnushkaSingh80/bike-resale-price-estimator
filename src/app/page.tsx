import { redirect } from "next/navigation";
import { EstimatorClient } from "@/components/EstimatorClient";
import { getSessionUser } from "@/lib/auth";
import { ASSUMPTION_NOTE, getGroupedCatalog } from "@/lib/pricing/catalog";
import { getCurrentKolkataYear } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <EstimatorClient
      user={user}
      catalog={getGroupedCatalog()}
      assumptionNote={ASSUMPTION_NOTE}
      referenceYear={getCurrentKolkataYear()}
    />
  );
}
