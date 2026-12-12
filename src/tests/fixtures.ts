import { fakerEN_NG as faker } from "@faker-js/faker";

import JWT from "@/helpers/jwt";

faker.seed(123);

export const date = faker.date.past();
export const tenantId = "org_testTenant000000000";

export const user = {
  id: 1,
  email: "test@example.com",
  password: "hashed-password",
  role: "admin" as const,
  tenantId,
  firstName: "Test",
  lastName: "User",
  created_at: date,
  updated_at: date,
};

export const safeUser = {
  id: user.id,
  email: user.email,
  role: user.role,
  tenantId: user.tenantId,
  firstName: user.firstName,
  lastName: user.lastName,
  created_at: user.created_at,
  updated_at: user.updated_at,
};

export const tenant = {
  id: tenantId,
  name: "Test Organization",
  email: "org@example.com",
  plan: "free",
  quota: 1000,
  strategy: "fixed_window",
  windowSeconds: 60,
  stripeCustomerId: null,
  isActive: true,
  settings: null,
  createdAt: date,
  updatedAt: date,
};

export const apiKey = {
  id: 1,
  keyPrefix: "sk_live_",
  userId: user.id,
  tenantId,
  name: "Test Key",
  description: null,
  scopes: ["read"],
  rateLimitOverride: null,
  expiresAt: null,
  lastUsedAt: null,
  revokedAt: null,
  ipAllowlist: null,
  metadata: null,
  createdAt: date,
  updatedAt: date,
};

export const rateLimitEvent = {
  time: date,
  tenantId,
  apiKeyId: apiKey.id,
  ipAddress: "127.0.0.1",
  endpoint: "/api/v1/check",
  method: "POST",
  userAgent: "vitest",
  statusCode: 200,
  requestDurationMs: 12,
  responseSize: 128,
  isBlocked: false,
  remainingQuota: 99,
};

export const webhook = {
  id: 1,
  userId: user.id,
  url: "https://example.com/webhook",
  secret: null,
  events: ["quota_warning"],
  isActive: true,
  headers: null,
  createdAt: date,
  updatedAt: date,
};

export const alert = {
  id: 1,
  tenantId,
  userId: user.id,
  name: "Quota warning",
  channel: "email" as const,
  type: "quota_warning" as const,
  threshold: 80,
  isActive: true,
  config: {},
  createdAt: date,
  updatedAt: date,
};

export const makeAccessToken = (
  payload: Record<string, unknown> = {},
  expiresIn?: number,
) =>
  JWT.encode(
    {
      id: user.id,
      tenantId,
      email: user.email,
      role: user.role,
      ...payload,
    },
    expiresIn,
  );
