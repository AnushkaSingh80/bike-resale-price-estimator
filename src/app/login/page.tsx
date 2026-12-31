import { redirect } from "next/navigation";
import { SessionConfigError, getSessionUser } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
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
  if (user) {
    redirect("/");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Used Bike Price Estimator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with the demo reviewer account to access the estimator.
          </p>
        </div>

        <LoginForm />

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">Demo test credentials</p>
          <p className="mt-1">
            Email: <code className="rounded bg-white px-1 py-0.5">demo@bikeestimator.app</code>
          </p>
          <p className="mt-0.5">
            Password: <code className="rounded bg-white px-1 py-0.5">DemoPass123!</code>
          </p>
          <p className="mt-2 text-slate-500">
            Demo-only login — not intended for production security.
          </p>
        </div>
      </div>
    </main>
  );
}
