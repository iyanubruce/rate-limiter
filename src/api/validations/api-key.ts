import type { FastifySchema } from "fastify";
import {
  apiKeySchema,
  bearerAuth,
  errorResponses,
  paginationSchema,
} from "./common";

export const listKeysSchema: FastifySchema = {
  tags: ["api-keys"],
  summary: "List API keys for the current user",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      limit: { type: "integer", default: 20, minimum: 1, maximum: 100 },
      page: { type: "integer", default: 1, minimum: 1 },
      status: {
        type: "string",
        enum: ["active", "revoked", "all"],
        default: "active",
      },
      search: { type: "string", maxLength: 50, description: "Search by name" },
    },
  },
  response: {
    200: {
      type: "object",
      required: ["keys", "pagination"],
      properties: {
        keys: { type: "array", items: apiKeySchema },
        pagination: paginationSchema,
      },
    },
    403: errorResponses[403],
    500: errorResponses[500],
  },
};

export const createKeySchema: FastifySchema = {
  tags: ["api-keys"],
  summary: "Create a new API key",
  security: bearerAuth,
  body: {
    type: "object",
    required: ["name"],
    additionalProperties: false,
    properties: {
      name: { type: "string", minLength: 3, maxLength: 100 },
      description: { type: "string", maxLength: 255 },
      keyPrefix: {
        type: "string",
        maxLength: 12,
        default: "sk_live_",
        description: "Prefix prepended to the generated key",
      },
      scopes: {
        type: "array",
        items: { type: "string", enum: ["read", "write", "admin"] },
        default: ["read"],
      },
      rateLimitOverride: {
        type: "object",
        properties: {
          requestsPerSecond: { type: "integer", minimum: 1, maximum: 10000 },
          burstSize: { type: "integer", minimum: 1 },
          windowMs: { type: "integer", minimum: 1000 },
          strategy: {
            type: "string",
            enum: ["token-bucket", "sliding-window", "fixed-window"],
          },
          endpoints: {
            type: "object",
            additionalProperties: {
              type: "object",
              properties: {
                requestsPerSecond: { type: "integer", minimum: 1 },
                burstSize: { type: "integer", minimum: 1 },
              },
              required: ["requestsPerSecond"],
            },
          },
        },
      },
      expiresAt: { type: "string", format: "date-time" },
      ipAllowlist: {
        type: "array",
        items: { type: "string" },
        description: "IP addresses/CIDRs allowed to use this key",
      },
      metadata: { type: "object", additionalProperties: true },
    },
  },
  response: {
    201: {
      type: "object",
      properties: {
        apiKey: {
          type: "string",
          description: "⚠️ Store this securely - it won't be shown again",
        },
        keyId: { type: "integer" },
        name: { type: "string" },
        description: { type: ["string", "null"] },
        scopes: { type: ["array", "null"], items: { type: "string" } },
        rateLimitOverride: {
          type: ["object", "null"],
          additionalProperties: true,
        },
        expiresAt: { type: ["string", "null"], format: "date-time" },
        createdAt: { type: "string", format: "date-time" },
        isActive: { type: "boolean" },
      },
      required: ["apiKey", "keyId", "name", "createdAt", "isActive"],
    },
    400: errorResponses[400],
    403: errorResponses[403],
    409: errorResponses[409],
  },
};

export const updateKeySchema: FastifySchema = {
  tags: ["api-keys"],
  summary: "Update an API key",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["keyId"],
    properties: { keyId: { type: "integer" } },
  },
  body: {
    type: "object",
    additionalProperties: false,
    properties: {
      name: { type: "string", minLength: 3, maxLength: 100 },
      description: { type: "string", maxLength: 255 },
      scopes: {
        type: "array",
        items: { type: "string", enum: ["read", "write", "admin"] },
      },
      rateLimitOverride: {
        type: ["object", "null"],
        properties: {
          requestsPerSecond: { type: "integer", minimum: 1, maximum: 10000 },
          burstSize: { type: "integer", minimum: 1 },
          strategy: {
            type: "string",
            enum: ["token-bucket", "sliding-window", "fixed-window"],
          },
        },
      },
    },
    anyOf: [
      { required: ["name"] },
      { required: ["description"] },
      { required: ["scopes"] },
      { required: ["rateLimitOverride"] },
    ],
  },
  response: {
    200: apiKeySchema,
    400: errorResponses[400],
    403: errorResponses[403],
    404: errorResponses[404],
  },
};

export const deleteKeySchema: FastifySchema = {
  tags: ["api-keys"],
  summary: "Delete an API key",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["keyId"],
    properties: { keyId: { type: "integer" } },
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
      },
      required: ["success", "message"],
    },
    403: errorResponses[403],
    404: errorResponses[404],
  },
};

export const getKeySchema: FastifySchema = {
  tags: ["api-keys"],
  summary: "Get an API key by ID",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["keyId"],
    properties: { keyId: { type: "integer" } },
  },
  response: {
    200: apiKeySchema,
    403: errorResponses[403],
    404: errorResponses[404],
  },
};
