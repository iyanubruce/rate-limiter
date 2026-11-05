import type { FastifySchema } from "fastify";
import { bearerAuth, errorResponses, webhookSchema } from "./common";

const webhookEventEnum = [
  "quota_warning",
  "rate_limit_exceeded",
  "api_key_expiring",
  "error_rate_spike",
] as const;

const createWebhookResponse = {
  type: "object",
  properties: {
    id: { type: "integer" },
    url: { type: "string", format: "uri" },
    events: { type: "array", items: { type: "string" } },
    isActive: { type: "boolean" },
    createdAt: { type: "string", format: "date-time" },
  },
  required: ["id", "url", "events", "isActive", "createdAt"],
} as const;

const updateWebhookResponse = {
  type: "object",
  properties: {
    id: { type: "integer" },
    url: { type: "string", format: "uri" },
    events: { type: "array", items: { type: "string" } },
    isActive: { type: "boolean" },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
  },
  required: ["id", "url", "events", "isActive", "createdAt", "updatedAt"],
} as const;

export const createWebhookSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "Create a webhook",
  security: bearerAuth,
  body: {
    type: "object",
    required: ["url", "events"],
    additionalProperties: false,
    properties: {
      url: { type: "string", format: "uri", minLength: 1, maxLength: 500 },
      secret: { type: "string", maxLength: 255 },
      events: {
        type: "array",
        items: {
          type: "string",
          enum: webhookEventEnum,
        },
        minItems: 1,
      },
      isActive: { type: "boolean", default: true },
      headers: { type: "object", additionalProperties: { type: "string" } },
    },
  },
  response: {
    201: createWebhookResponse,
    400: errorResponses[400],
    403: errorResponses[403],
  },
};

export const updateWebhookSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "Update a webhook",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["webhookId"],
    properties: { webhookId: { type: "integer" } },
  },
  body: {
    type: "object",
    additionalProperties: false,
    properties: {
      url: { type: "string", format: "uri", maxLength: 500 },
      secret: { type: "string", maxLength: 255 },
      events: {
        type: "array",
        items: {
          type: "string",
          enum: webhookEventEnum,
        },
        minItems: 1,
      },
      isActive: { type: "boolean" },
      headers: { type: "object", additionalProperties: { type: "string" } },
    },
  },
  response: {
    200: updateWebhookResponse,
    400: errorResponses[400],
    403: errorResponses[403],
    404: errorResponses[404],
  },
};

export const listWebhooksSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "List webhooks for the current user",
  security: bearerAuth,
  response: {
    200: {
      type: "array",
      items: webhookSchema,
    },
    403: errorResponses[403],
  },
};

export const getWebhookSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "Get a webhook by ID",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["webhookId"],
    properties: { webhookId: { type: "integer" } },
  },
  response: {
    200: webhookSchema,
    403: errorResponses[403],
    404: errorResponses[404],
  },
};

export const deleteWebhookSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "Delete a webhook",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["webhookId"],
    properties: { webhookId: { type: "integer" } },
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
