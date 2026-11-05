import type { FastifySchema } from "fastify";
import { bearerAuth, errorResponses } from "./common";

export const aiAnalyticsSchema: FastifySchema = {
  tags: ["ai-analytics"],
  summary: "Ask a natural-language question about your analytics",
  security: bearerAuth,
  body: {
    type: "object",
    required: ["question"],
    properties: {
      question: { type: "string", minLength: 1, maxLength: 500 },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        answer: { type: "string" },
        data: { type: "object", additionalProperties: true },
      },
      required: ["answer", "data"],
    },
    400: errorResponses[400],
    403: errorResponses[403],
    500: errorResponses[500],
  },
};
