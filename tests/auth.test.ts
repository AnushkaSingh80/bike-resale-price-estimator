import { afterEach, describe, expect, it } from "vitest";
import {
  SessionConfigError,
  createSessionToken,
  getSessionSecret,
  verifySessionToken,
} from "@/lib/auth";

const originalNodeEnv = process.env.NODE_ENV;
const originalSecret = process.env.SESSION_SECRET;

function restoreEnv() {
  (process.env as Record<string, string | undefined>).NODE_ENV = originalNodeEnv;
  if (originalSecret === undefined) {
    delete process.env.SESSION_SECRET;
  } else {
    process.env.SESSION_SECRET = originalSecret;
  }
}

describe("SESSION_SECRET enforcement", () => {
  afterEach(restoreEnv);

  it("allows the local fallback outside production", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    delete process.env.SESSION_SECRET;

    expect(getSessionSecret()).toBe("local-demo-only-insecure-session-secret");
    const token = createSessionToken({ email: "demo@bikeestimator.app", name: "Demo" });
    expect(verifySessionToken(token)?.email).toBe("demo@bikeestimator.app");
  });

  it("fails loudly in production when SESSION_SECRET is missing", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.SESSION_SECRET;

    expect(() => getSessionSecret()).toThrow(SessionConfigError);
    expect(() =>
      createSessionToken({ email: "demo@bikeestimator.app", name: "Demo" }),
    ).toThrow(SessionConfigError);
    expect(() => verifySessionToken("a.b")).toThrow(SessionConfigError);
  });

  it("uses SESSION_SECRET in production when provided", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.SESSION_SECRET = "test-prod-secret-value";

    expect(getSessionSecret()).toBe("test-prod-secret-value");
    const token = createSessionToken({ email: "demo@bikeestimator.app", name: "Demo" });
    expect(verifySessionToken(token)?.email).toBe("demo@bikeestimator.app");
  });
});
