import { redirect } from "next/navigation";
import { EstimatorClient } from "@/components/EstimatorClient";
import { SessionConfigError, getSessionUser } from "@/lib/auth";
import { ASSUMPTION_NOTE, getGroupedCatalog } from "@/lib/pricing/catalog";
import { getCurrentKolkataYear } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let user;
  try {
    user = await getSessionUser();
  } catch (err) {
    if (err instanceof SessionConfigError) {
      return (
        <main className="flex min-h-screen items-center justify-center px-4 py-12">
          <div
            role="alert"
            className="w-full max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
          >
            <h1 className="text-base font-semibold text-rose-950">
              Server configuration error
            </h1>
            <p className="mt-1">{err.message}</p>
          </div>
        </main>
      );
    }
    throw err;
  }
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
