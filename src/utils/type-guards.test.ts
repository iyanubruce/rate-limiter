import { describe, expect, it } from "vitest";

import { sanitizeSearchInput, validatePagination } from "./type-guards";

describe("sanitizeSearchInput", () => {
  it("returns undefined for empty input", () => {
    expect(sanitizeSearchInput(undefined)).toBeUndefined();
    expect(sanitizeSearchInput("")).toBeUndefined();
  });

  it("escapes LIKE wildcards", () => {
    expect(sanitizeSearchInput("100%_test\\")).toBe("100\\%\\_test\\\\");
  });

  it("truncates input to 50 characters", () => {
    expect(sanitizeSearchInput("a".repeat(60))).toHaveLength(50);
  });
});

describe("validatePagination", () => {
  it("clamps limit to 1-100", () => {
    expect(validatePagination(0, 1)).toEqual({ limit: 1, page: 1 });
    expect(validatePagination(500, 1)).toEqual({ limit: 100, page: 1 });
    expect(validatePagination(20, 1)).toEqual({ limit: 20, page: 1 });
  });

  it("keeps page at least 1", () => {
    expect(validatePagination(20, 0)).toEqual({ limit: 20, page: 1 });
    expect(validatePagination(20, -5)).toEqual({ limit: 20, page: 1 });
    expect(validatePagination(20, 3)).toEqual({ limit: 20, page: 3 });
  });
});
