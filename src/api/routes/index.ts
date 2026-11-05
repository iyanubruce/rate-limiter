import type { FastifyInstance } from "fastify";
import logger from "../../utils/logger";
import healthRoutes from "./health";
import authRoutes from "./auth";
import apiKeyRoutes from "./api-keys";
import analyticsRoutes from "./analytics";
import tenantsRoutes from "./tenants";
import webhookRoutes from "./webhooks";
import stripeWebhookRoutes from "./webhooks/stripe";
import alertsRoutes from "./alerts";
import aiAnalyticsRoutes from "./ai-analytics";

export async function registerRoutes(app: FastifyInstance) {
  app.get(
    "/",
    {
      schema: {
        summary: "API information",
        description: "Service metadata and links",
        tags: ["info"],
        response: {
          200: {
            type: "object",
            properties: {
              name: { type: "string" },
              version: { type: "string" },
              status: { type: "string" },
              timestamp: { type: "string" },
              docs: { type: "string" },
            },
          },
        },
      },
    },
    async (request) => {
      return {
        name: "RateLimitr",
        version: "1.0.0",
        status: "running",
        timestamp: new Date().toISOString(),
        docs: `${request.protocol}://${request.hostname}/docs`,
      };
    },
  );

  await app.register(healthRoutes, { prefix: "/health" });
  await app.register(authRoutes, { prefix: "/auth" });
  await app.register(apiKeyRoutes, { prefix: "/api-keys" });
  await app.register(analyticsRoutes, { prefix: "/analytics" });
  await app.register(tenantsRoutes, { prefix: "/tenants" });
  await app.register(webhookRoutes, { prefix: "/webhooks" });
  await app.register(stripeWebhookRoutes, { prefix: "/webhooks/stripe" });
  await app.register(alertsRoutes, { prefix: "/" });
  await app.register(aiAnalyticsRoutes, { prefix: "/ai/analytics" });
  logger.info("✓ Routes registered");
}
