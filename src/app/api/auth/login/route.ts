import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SessionConfigError,
  createSessionToken,
  getSessionCookieOptions,
  getSessionSecret,
  verifyDemoCredentials,
} from "@/lib/auth";
import { extractFieldErrors, loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    getSessionSecret();
  } catch (err) {
    if (err instanceof SessionConfigError) {
      return NextResponse.json(
        { error: { code: "CONFIG_ERROR", message: err.message } },
        { status: 500 },
      );
    }
    throw err;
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Please provide a valid email and password.",
          fieldErrors: extractFieldErrors(parsed.error),
        },
      },
      { status: 400 },
    );
  }

  const user = verifyDemoCredentials(parsed.data.email, parsed.data.password);
  if (!user) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password.",
        },
      },
      { status: 401 },
    );
  }

  const forwardedProto = request.headers.get("x-forwarded-proto");
  const isHttps =
    request.nextUrl.protocol === "https:" || forwardedProto === "https";

  const token = createSessionToken(user);
  const response = NextResponse.json({ user }, { status: 200 });
  response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(isHttps));
  return response;
}
