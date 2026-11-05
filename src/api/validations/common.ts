import type { FastifySchema } from "fastify";

export const bearerAuth = [{ bearerAuth: [] }];

export const errorResponses = {
  400: { $ref: "errors#/$defs/badRequest" },
  401: { $ref: "errors#/$defs/unauthorized" },
  403: { $ref: "errors#/$defs/forbidden" },
  404: { $ref: "errors#/$defs/notFound" },
  409: { $ref: "errors#/$defs/conflict" },
  500: { $ref: "errors#/$defs/internalServerError" },
} as const;

const dateTime = { type: "string", format: "date-time" } as const;
const nullableDateTime = {
  type: ["string", "null"],
  format: "date-time",
} as const;
const nullableString = { type: ["string", "null"] } as const;

export const userSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    email: { type: "string", format: "email" },
    role: { type: "string", enum: ["admin", "user"] },
    tenantId: { type: "string" },
    firstName: { type: "string" },
    lastName: { type: "string" },
    created_at: dateTime,
    updated_at: dateTime,
  },
  required: [
    "id",
    "email",
    "role",
    "tenantId",
    "firstName",
    "lastName",
    "created_at",
    "updated_at",
  ],
} as const;

export const authResponseSchema = {
  type: "object",
  properties: {
    user: userSchema,
    token: { type: "string", description: "JWT access token" },
  },
  required: ["user", "token"],
} as const;

export const apiKeySchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    keyPrefix: { type: "string", example: "sk_live_" },
    userId: { type: "integer" },
    tenantId: { type: "string" },
    name: { type: "string" },
    description: nullableString,
    scopes: { type: ["array", "null"], items: { type: "string" } },
    rateLimitOverride: {
      type: ["object", "null"],
      properties: {
        requestsPerSecond: { type: "integer" },
        burstSize: { type: "integer" },
        windowMs: { type: "integer" },
        strategy: { type: "string" },
        endpoints: { type: "object", additionalProperties: true },
        priority: { type: "integer" },
        expiresAt: { type: "string" },
        meta: { type: "object", additionalProperties: true },
      },
    },
    expiresAt: nullableDateTime,
    lastUsedAt: nullableDateTime,
    revokedAt: nullableDateTime,
    ipAllowlist: { type: ["array", "null"], items: { type: "string" } },
    metadata: { type: ["object", "null"], additionalProperties: true },
    createdAt: dateTime,
    updatedAt: dateTime,
  },
  required: ["id", "keyPrefix", "userId", "tenantId", "name", "createdAt", "updatedAt"],
} as const;

export const paginationSchema = {
  type: "object",
  properties: {
    total: { type: "integer" },
    limit: { type: "integer" },
    page: { type: "integer" },
    hasMore: { type: "boolean" },
    nextPage: { type: ["integer", "null"] },
    totalPages: { type: "integer" },
  },
  required: ["total", "limit", "page", "hasMore", "nextPage", "totalPages"],
} as const;

export const webhookSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    userId: { type: "integer" },
    url: { type: "string", format: "uri" },
    secret: nullableString,
    events: { type: "array", items: { type: "string" } },
    isActive: { type: "boolean" },
    headers: { type: ["object", "null"], additionalProperties: true },
    createdAt: dateTime,
    updatedAt: dateTime,
  },
  required: ["id", "userId", "url", "events", "isActive", "createdAt", "updatedAt"],
} as const;

export const alertSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    tenantId: { type: "string" },
    userId: { type: "integer" },
    name: { type: "string" },
    channel: {
      type: "string",
      enum: ["email", "webhook", "slack", "discord"],
    },
    type: {
      type: "string",
      enum: [
        "quota_warning",
        "rate_limit_exceeded",
        "api_key_expiring",
        "error_rate_spike",
      ],
    },
    threshold: { type: "integer" },
    isActive: { type: "boolean" },
    config: { type: ["object", "null"], additionalProperties: true },
    createdAt: dateTime,
    updatedAt: dateTime,
  },
  required: [
    "id",
    "tenantId",
    "userId",
    "name",
    "channel",
    "type",
    "threshold",
    "isActive",
    "createdAt",
    "updatedAt",
  ],
} as const;

export const rateLimitEventSchema = {
  type: "object",
  properties: {
    time: dateTime,
    tenantId: { type: "string" },
    apiKeyId: { type: "integer" },
    ipAddress: { type: "string" },
    endpoint: { type: "string" },
    method: { type: "string" },
    userAgent: nullableString,
    statusCode: { type: "integer" },
    requestDurationMs: { type: ["integer", "null"] },
    responseSize: { type: ["integer", "null"] },
    isBlocked: { type: "boolean" },
    remainingQuota: { type: ["integer", "null"] },
  },
  required: ["time", "tenantId", "apiKeyId", "ipAddress", "endpoint", "method", "statusCode", "isBlocked"],
} as const;

export type { FastifySchema };
