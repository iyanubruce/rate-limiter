import { beforeEach, describe, expect, it, vi } from "vitest";

const { checkRateLimit } = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
}));

vi.mock("@/services/rate-limit-service", () => ({
  default: class {
    checkRateLimit = checkRateLimit;
  },
}));

import { createCheckHandler } from "./controller";

const makeRequest = (body: Record<string, unknown> = {}) =>
  ({
    headers: new Headers({
      "x-api-key": "test-key",
      "user-agent": "vitest",
    }),
    body: {
      tenantId: "org_test",
      identifier: "127.0.0.1",
      ...body,
    },
  }) as any;

const allowedResult = {
  allowed: true,
  remaining: 9,
  resetAt: Date.now() + 60_000,
  limit: 10,
  strategy: "fixed_window",
};

describe("traffic check controller", () => {
  beforeEach(() => {
    checkRateLimit.mockResolvedValue(allowedResult);
  });

  it("returns 200 and rate limit headers when allowed", async () => {
    const handler = createCheckHandler();

    const response = await handler(makeRequest());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("X-RateLimit-Remaining")).toBe("9");
    expect(body).toMatchObject({ allowed: true, remaining: 9 });
  });

  it("returns 429 when the quota is exceeded", async () => {
    checkRateLimit.mockResolvedValue({
      allowed: false,
      remaining: 0,
      resetAt: Date.now() + 60_000,
      limit: 10,
      strategy: "fixed_window",
      retryAfter: 30,
    });

    const handler = createCheckHandler();
    const response = await handler(makeRequest());

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("30");
  });

  it("returns 401 for an unknown or revoked API key", async () => {
    checkRateLimit.mockResolvedValue({
      ...allowedResult,
      allowed: false,
      blockedReason: "api_key_not_found_or_revoked",
    });

    const handler = createCheckHandler();
    const response = await handler(makeRequest());

    expect(response.status).toBe(401);
  });

  it("returns 500 when the service throws", async () => {
    checkRateLimit.mockRejectedValue(new Error("boom"));

    const handler = createCheckHandler();
    const response = await handler(makeRequest());

    expect(response.status).toBe(500);
  });
});
