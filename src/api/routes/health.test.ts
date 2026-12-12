import { describe, expect, it, vi } from "vitest";

vi.mock("@/config/database");

import { createTestApp } from "@/tests/helpers/create-test-app";

describe("health routes", () => {
  it("returns the basic health payload", async () => {
    const app = await createTestApp();

    const response = await app.inject({ method: "GET", url: "/health" });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body).toMatchObject({ status: "ok" });
    expect(typeof body.uptime).toBe("number");
    expect(typeof body.timestamp).toBe("string");
  });

  it("returns the detailed health payload", async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: "GET",
      url: "/health/detailed",
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.status).toBe("healthy");
    expect(body.components.redis.connected).toBe(true);
    expect(body.components.database.connected).toBe(true);
  });
});
