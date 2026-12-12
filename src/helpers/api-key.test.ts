import { describe, expect, it } from "vitest";

import { parseWhereQueryForListApiKeys, validateRateLimitOverride } from "./api-key";

describe("parseWhereQueryForListApiKeys", () => {
  it("defaults to limit 20 and page 1", () => {
    const result = parseWhereQueryForListApiKeys({}, 1);

    expect(result).toMatchObject({ limit: 20, page: 1, offset: 0 });
    expect(result.query).toBeDefined();
  });

  it("converts page into an offset", () => {
    const result = parseWhereQueryForListApiKeys({ limit: 10, page: 3 }, 1);

    expect(result).toMatchObject({ limit: 10, page: 3, offset: 20 });
  });

  it("clamps out-of-range pagination values", () => {
    const result = parseWhereQueryForListApiKeys(
      { limit: 500, page: 0 },
      1,
    );

    expect(result).toMatchObject({ limit: 100, page: 1, offset: 0 });
  });
});

describe("validateRateLimitOverride", () => {
  it("allows no override", () => {
    expect(() => validateRateLimitOverride(undefined, "free")).not.toThrow();
  });

  it("rejects a strategy not available on the plan", () => {
    expect(() =>
      validateRateLimitOverride({ strategy: "token-bucket" }, "free"),
    ).toThrow(/not allowed on the free plan/);
  });

  it("accepts an allowed strategy", () => {
    expect(() =>
      validateRateLimitOverride({ strategy: "fixed-window" }, "free"),
    ).not.toThrow();
  });

  it("enforces plan limits", () => {
    expect(() =>
      validateRateLimitOverride({ requestsPerSecond: 101 }, "free"),
    ).toThrow(/requestsPerSecond must be between/);

    expect(() =>
      validateRateLimitOverride({ burstSize: 0 }, "free"),
    ).toThrow(/burstSize must be between/);
  });
});
