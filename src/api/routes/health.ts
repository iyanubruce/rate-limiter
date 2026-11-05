import type { FastifyPluginAsync } from "fastify";
import * as healthHandler from "../request-handlers/health";

const healthResponse = {
  type: "object",
  properties: {
    status: { type: "string", example: "ok" },
    uptime: { type: "number", description: "Process uptime in seconds" },
    timestamp: { type: "string", format: "date-time" },
  },
  required: ["status", "uptime", "timestamp"],
} as const;

const detailedHealthResponse = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["healthy", "degraded"] },
    timestamp: { type: "string", format: "date-time" },
    uptime: { type: "number" },
    version: { type: "string" },
    latencyMs: { type: "integer" },
    components: {
      type: "object",
      properties: {
        redis: {
          type: "object",
          properties: {
            connected: { type: "boolean" },
            latencyMs: { type: "integer" },
            host: { type: "string" },
            error: { type: "string" },
          },
          required: ["connected", "latencyMs"],
        },
        database: {
          type: "object",
          properties: {
            connected: { type: "boolean" },
            latencyMs: { type: "integer" },
            error: { type: "string" },
          },
          required: ["connected", "latencyMs"],
        },
      },
      required: ["redis", "database"],
    },
    memory: {
      type: "object",
      properties: {
        rss: { type: "integer" },
        heapTotal: { type: "integer" },
        heapUsed: { type: "integer" },
        external: { type: "integer" },
      },
      required: ["rss", "heapTotal", "heapUsed", "external"],
    },
    cpu: {
      type: "object",
      properties: {
        nodeVersion: { type: "string" },
        platform: { type: "string" },
        arch: { type: "string" },
      },
      required: ["nodeVersion", "platform", "arch"],
    },
  },
  required: [
    "status",
    "timestamp",
    "uptime",
    "version",
    "latencyMs",
    "components",
    "memory",
    "cpu",
  ],
} as const;

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get(
    "/",
    {
      schema: {
        tags: ["health"],
        summary: "Basic health check",
        response: { 200: healthResponse },
      },
    },
    healthHandler.healthHandler,
  );

  fastify.get(
    "/detailed",
    {
      schema: {
        tags: ["health"],
        summary: "Detailed health check with dependency and resource status",
        response: {
          200: detailedHealthResponse,
          503: detailedHealthResponse,
        },
      },
    },
    healthHandler.detailedHealthHandler,
  );
};

export default healthRoutes;
