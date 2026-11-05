import type { FastifySchema } from "fastify";
import { bearerAuth, errorResponses } from "./common";

export const upgradeTenantSchema: FastifySchema = {
  tags: ["tenants"],
  summary: "Create a Stripe checkout session to upgrade the tenant plan",
  security: bearerAuth,
  body: {
    type: "object",
    required: ["plan"],
    properties: {
      plan: {
        type: "string",
        enum: ["free", "pro", "enterprise"],
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        sessionId: { type: "string" },
        url: { type: "string", format: "uri" },
      },
      required: ["sessionId", "url"],
    },
    400: errorResponses[400],
    403: errorResponses[403],
    500: errorResponses[500],
  },
};
