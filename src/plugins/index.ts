import type { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import compress from "@fastify/compress";
import config from "../config/env";
import { minutes } from "../helpers/rate-limit";
import fp from "fastify-plugin";
import logger from "../utils/logger";
import { errorSchemas } from "../api/validations/error";

export async function registerPlugins(app: FastifyInstance) {
  await app.register(
    fp(async (instance) => {
      instance.addSchema(errorSchemas);
    }),
  );
  // Compression
  await app.register(compress, {
    global: true,
    threshold: 1024, // Only compress responses > 1KB
  });

  // CORS
  await app.register(cors, {
    origin:
      config.server.env === "development" ? "*" : config.server.corsOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
  });

  // Security headers
  await app.register(helmet, {
    contentSecurityPolicy: config.server.env === "production",
    crossOriginEmbedderPolicy: false,
  });

  // Rate limiting (meta!)
  await app.register(rateLimit, {
    max: 100,
    timeWindow: minutes(1),
    redis: app.redis.client,
    nameSpace: "fastify-rate-limit:",
    skipOnError: true,
  });

  // Swagger documentation
  await app.register(swagger, {
    swagger: {
      info: {
        title: "RateLimitr API",
        description:
          "Production-grade distributed rate limiting service with real-time analytics and multi-tenant support",
        version: "1.0.0",
      },
      schemes: config.server.env === "production" ? ["https"] : ["http"],
      consumes: ["application/json"],
      produces: ["application/json"],
      tags: [
        { name: "info", description: "Service metadata" },
        { name: "health", description: "Health check endpoints" },
        { name: "auth", description: "Registration, login and token refresh" },
        { name: "api-keys", description: "API key management" },
        { name: "analytics", description: "Analytics and reporting" },
        { name: "tenants", description: "Tenant and billing management" },
        { name: "webhooks", description: "Webhook configuration" },
        { name: "alerts", description: "Alert configuration" },
        {
          name: "ai-analytics",
          description: "Natural-language analytics queries",
        },
      ],
      securityDefinitions: {
        bearerAuth: {
          type: "apiKey",
          name: "Authorization",
          in: "header",
          description: "Bearer JWT, e.g. `Bearer <token>`",
        },
        apiKey: {
          type: "apiKey",
          name: "X-API-Key",
          in: "header",
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
    uiConfig: {
      docExpansion: "list",
      deepLinking: true,
    },
    staticCSP: true,
    transformStaticCSP: (header) =>
      header.replace(/upgrade-insecure-requests;?/g, ""),
  });

  logger.info("✓ Plugins registered");
}
