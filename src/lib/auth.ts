import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "bike_estimator_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export const DEMO_USER_DEFAULT_EMAIL = "demo@bikeestimator.app";
export const DEMO_USER_DEFAULT_NAME = "Demo Reviewer";

export interface SessionUser {
  email: string;
  name: string;
}

interface SessionPayload extends SessionUser {
  exp: number;
}

function getDemoCredentials(): { email: string; password: string } {
  return {
    email: (process.env.DEMO_EMAIL || DEMO_USER_DEFAULT_EMAIL).trim().toLowerCase(),
    password: process.env.DEMO_PASSWORD || "DemoPass123!",
  };
}

export class SessionConfigError extends Error {
  constructor(message = "Server misconfigured: SESSION_SECRET must be set in production.") {
    super(message);
    this.name = "SessionConfigError";
  }
}

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret) return secret;

  if (process.env.NODE_ENV === "production") {
    throw new SessionConfigError();
  }

  return "local-demo-only-insecure-session-secret";
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
}

export function verifyDemoCredentials(email: string, password: string): SessionUser | null {
  const creds = getDemoCredentials();
  const normalizedEmail = email.trim().toLowerCase();
  const emailOk = safeEqual(normalizedEmail, creds.email);
  const passwordOk = safeEqual(password, creds.password);
  if (!emailOk || !passwordOk) return null;
  return { email: creds.email, name: DEMO_USER_DEFAULT_NAME };
}

export function createSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    ...user,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  const expectedSig = sign(encoded);
  if (!safeEqual(providedSig, expectedSig)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;
    if (
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }
    if (Date.now() >= payload.exp) return null;
    return { email: payload.email, name: payload.name };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  // Fail session checks in production when SESSION_SECRET is unset, even without a cookie.
  getSessionSecret();
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE_NAME)?.value);
}

export function getSessionCookieOptions(isHttps: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}
