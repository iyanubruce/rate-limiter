import type { FastifySchema } from "fastify";
import {
  alertSchema,
  bearerAuth,
  errorResponses,
  webhookSchema,
} from "./common";

const alertChannels = ["email", "webhook", "slack", "discord"] as const;
const alertTypes = [
  "quota_warning",
  "rate_limit_exceeded",
  "api_key_expiring",
  "error_rate_spike",
] as const;
const webhookEvents = [
  "quota_warning",
  "rate_limit_exceeded",
  "api_key_expiring",
  "error_rate_spike",
  "strategy_changed",
] as const;

const paginationQuery = {
  type: "object",
  properties: {
    limit: { type: "integer", minimum: 1, maximum: 100, default: 50 },
    offset: { type: "integer", minimum: 0, default: 0 },
    isActive: { type: "boolean" },
  },
} as const;

export const listAlertsSchema: FastifySchema = {
  tags: ["alerts"],
  summary: "List alerts for the current tenant",
  security: bearerAuth,
  querystring: paginationQuery,
  response: {
    200: {
      type: "object",
      properties: {
        alerts: { type: "array", items: alertSchema },
        count: { type: "integer" },
      },
      required: ["alerts", "count"],
    },
    403: errorResponses[403],
  },
};

export const createAlertSchema: FastifySchema = {
  tags: ["alerts"],
  summary: "Create an alert",
  security: bearerAuth,
  body: {
    type: "object",
    required: ["name", "channel", "type", "threshold"],
    properties: {
      name: { type: "string", minLength: 1, maxLength: 255 },
      channel: { type: "string", enum: alertChannels },
      type: { type: "string", enum: alertTypes },
      threshold: { type: "integer", minimum: 1, maximum: 100 },
      config: { type: "object", additionalProperties: true },
      isActive: { type: "boolean", default: true },
    },
  },
  response: {
    201: alertSchema,
    400: errorResponses[400],
    403: errorResponses[403],
  },
};

export const updateAlertSchema: FastifySchema = {
  tags: ["alerts"],
  summary: "Update an alert",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["alertId"],
    properties: { alertId: { type: "integer" } },
  },
  body: {
    type: "object",
    properties: {
      name: { type: "string", minLength: 1, maxLength: 255 },
      channel: { type: "string", enum: alertChannels },
      type: { type: "string", enum: alertTypes },
      threshold: { type: "integer", minimum: 1, maximum: 100 },
      config: { type: "object", additionalProperties: true },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: alertSchema,
    400: errorResponses[400],
    403: errorResponses[403],
    404: errorResponses[404],
  },
};

export const deleteAlertSchema: FastifySchema = {
  tags: ["alerts"],
  summary: "Delete an alert",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["alertId"],
    properties: { alertId: { type: "integer" } },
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

export const listV1WebhooksSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "List webhooks (v1)",
  security: bearerAuth,
  querystring: paginationQuery,
  response: {
    200: {
      type: "object",
      properties: {
        webhooks: { type: "array", items: webhookSchema },
        count: { type: "integer" },
      },
      required: ["webhooks", "count"],
    },
    403: errorResponses[403],
  },
};

export const createV1WebhookSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "Create a webhook (v1)",
  security: bearerAuth,
  body: {
    type: "object",
    required: ["url", "events"],
    properties: {
      url: { type: "string", format: "uri", maxLength: 500 },
      events: {
        type: "array",
        items: { type: "string", enum: webhookEvents },
        minItems: 1,
      },
      secret: { type: "string", maxLength: 255 },
      headers: { type: "object", additionalProperties: true },
      isActive: { type: "boolean", default: true },
    },
  },
  response: {
    201: webhookSchema,
    400: errorResponses[400],
    403: errorResponses[403],
  },
};

export const updateV1WebhookSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "Update a webhook (v1)",
  security: bearerAuth,
  params: {
    type: "object",
    required: ["webhookId"],
    properties: { webhookId: { type: "integer" } },
  },
  body: {
    type: "object",
    properties: {
      url: { type: "string", format: "uri", maxLength: 500 },
      events: { type: "array", items: { type: "string" } },
      secret: { type: "string", maxLength: 255 },
      headers: { type: "object", additionalProperties: true },
      isActive: { type: "boolean" },
    },
  },
  response: {
    200: webhookSchema,
    400: errorResponses[400],
    403: errorResponses[403],
    404: errorResponses[404],
  },
};

export const deleteV1WebhookSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "Delete a webhook (v1)",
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

export const testV1WebhookSchema: FastifySchema = {
  tags: ["webhooks"],
  summary: "Send a test payload to a webhook (v1)",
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
        statusCode: { type: "integer" },
        message: { type: "string" },
      },
      required: ["success", "statusCode", "message"],
    },
    403: errorResponses[403],
    404: errorResponses[404],
  },
};
