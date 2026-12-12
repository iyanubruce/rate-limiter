import { beforeEach, describe, expect, it, vi } from "vitest";

const { listKeys, createKey } = vi.hoisted(() => ({
  listKeys: vi.fn(),
  createKey: vi.fn(),
}));

vi.mock("@/api/controllers/api-key", () => ({
  listKeys,
  createKey,
  updateKey: vi.fn(),
  getKeyById: vi.fn(),
  deleteKey: vi.fn(),
}));
vi.mock("@/api/middleware/validate-access-token", () => ({
  validateAccessToken: async (request: any) => {
    request.user = { id: 1, tenantId: "org_test" };
  },
}));
vi.mock("@/config/database");

import { createTestApp } from "@/tests/helpers/create-test-app";
import { apiKey } from "@/tests/fixtures";

describe("API key routes", () => {
  beforeEach(() => {
    listKeys.mockResolvedValue({
      keys: [apiKey],
      pagination: {
        total: 1,
        limit: 5,
        page: 2,
        hasMore: false,
        nextPage: null,
        totalPages: 1,
      },
    });

    createKey.mockResolvedValue({
      apiKey: "sk_live_generated",
      keyId: 1,
      name: "Test Key",
      description: null,
      scopes: ["read"],
      rateLimitOverride: null,
      expiresAt: null,
      createdAt: new Date(),
      isActive: true,
    });
  });

  it("passes the page query through to the controller", async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: "GET",
      url: "/api-keys/keys?page=2&limit=5",
      headers: { authorization: "Bearer token" },
    });

    expect(response.statusCode).toBe(200);
    expect(listKeys).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, limit: 5 }),
      1,
    );
    expect(response.json().pagination).toMatchObject({ page: 2, limit: 5 });
  });

  it("ignores the legacy offset parameter", async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: "GET",
      url: "/api-keys/keys?offset=5",
      headers: { authorization: "Bearer token" },
    });

    expect(response.statusCode).toBe(200);
    expect(listKeys).toHaveBeenCalledOnce();
    expect(listKeys.mock.calls[0]?.[0]).not.toHaveProperty("offset");
  });

  it("accepts the documented create-key fields", async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: "POST",
      url: "/api-keys/keys",
      headers: { authorization: "Bearer token" },
      payload: {
        name: "Test Key",
        keyPrefix: "sk_test_",
        scopes: ["read", "write"],
        metadata: { env: "test" },
        ipAllowlist: ["127.0.0.1"],
      },
    });

    expect(response.statusCode).toBe(201);
    expect(createKey).toHaveBeenCalledWith(
      expect.objectContaining({
        keyPrefix: "sk_test_",
        metadata: { env: "test" },
        ipAllowlist: ["127.0.0.1"],
      }),
      1,
      "org_test",
    );
    expect(response.json()).toMatchObject({ apiKey: "sk_live_generated" });
  });
});
