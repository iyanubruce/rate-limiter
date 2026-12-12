import { beforeEach, describe, expect, it, vi } from "vitest";

const { register, login, refresh } = vi.hoisted(() => ({
  register: vi.fn(),
  login: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/api/controllers/auth", () => ({ register, login, refresh }));
vi.mock("@/config/database");

import { createTestApp } from "@/tests/helpers/create-test-app";
import { safeUser } from "@/tests/fixtures";

describe("auth routes", () => {
  beforeEach(() => {
    register.mockResolvedValue({ user: safeUser, token: "access-token" });
    login.mockResolvedValue({ user: safeUser, token: "access-token" });
    refresh.mockResolvedValue({ token: "new-token", expiresIn: 3600 });
  });

  it("registers a user and returns 201", async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: {
        email: "test@example.com",
        password: "Password123@",
        organizationEmail: "org@example.com",
        organizationName: "Test Org",
        firstName: "Test",
        lastName: "User",
      },
    });
    const body = response.json();

    expect(response.statusCode).toBe(201);
    expect(body.token).toBe("access-token");
    expect(body.user).toMatchObject({ email: "test@example.com" });
    expect(register).toHaveBeenCalledOnce();
  });

  it("logs a user in", async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "test@example.com", password: "Password123@" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ token: "access-token" });
    expect(login).toHaveBeenCalledWith("test@example.com", "Password123@");
  });

  it("rejects an invalid login body", async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "not-an-email" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: true });
    expect(login).not.toHaveBeenCalled();
  });

  it("refreshes a token", async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: "POST",
      url: "/auth/refresh",
      payload: { token: "old-token" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      token: "new-token",
      expiresIn: 3600,
    });
  });
});
