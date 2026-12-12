import { beforeEach, describe, expect, it, vi } from "vitest";

const { findById } = vi.hoisted(() => ({ findById: vi.fn() }));

vi.mock("@/database/repositories/user", () => ({
  default: class {
    findById = findById;
  },
}));
vi.mock("@/config/database");

import { validateAccessToken } from "./validate-access-token";
import { makeAccessToken, user } from "@/tests/fixtures";

const request = (authorization?: string) =>
  ({ headers: authorization ? { authorization } : {} }) as any;

describe("validateAccessToken", () => {
  beforeEach(() => {
    findById.mockResolvedValue(user);
  });

  it("rejects a request without a token", async () => {
    await expect(validateAccessToken(request(), {} as any)).rejects.toMatchObject(
      { message: "Unauthorized" },
    );
  });

  it("rejects an invalid token", async () => {
    await expect(
      validateAccessToken(request("Bearer not-a-token"), {} as any),
    ).rejects.toThrow();
  });

  it("attaches the user to the request", async () => {
    const req = request(`Bearer ${makeAccessToken()}`);

    await validateAccessToken(req, {} as any);

    expect(findById).toHaveBeenCalledWith(user.id);
    expect(req.user).toBe(user);
  });

  it("rejects a token for a missing user", async () => {
    findById.mockResolvedValue(null);

    await expect(
      validateAccessToken(request(`Bearer ${makeAccessToken()}`), {} as any),
    ).rejects.toMatchObject({ message: "Unauthorized" });
  });
});
