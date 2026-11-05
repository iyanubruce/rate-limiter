import type { FastifySchema } from "fastify";
import {
  bearerAuth,
  errorResponses,
  rateLimitEventSchema,
} from "./common";

const dateRangeQuery = {
  startDate: { type: "string", format: "date" },
  endDate: { type: "string", format: "date" },
} as const;

const commonErrors = {
  403: errorResponses[403],
  500: errorResponses[500],
} as const;

const topEndpointSchema = {
  type: "object",
  properties: {
    endpoint: { type: "string" },
    count: { type: "integer" },
    blocked: { type: "integer" },
    avgDuration: { type: ["number", "null"] },
  },
  required: ["endpoint", "count", "blocked"],
} as const;

const timeseriesPointSchema = {
  type: "object",
  properties: {
    time: { type: "string", format: "date-time" },
    totalRequests: { type: "integer" },
    blockedRequests: { type: "integer" },
    avgDuration: { type: ["number", "null"] },
  },
  required: ["time", "totalRequests", "blockedRequests"],
} as const;

const blockedEntrySchema = {
  type: "object",
  properties: {
    ipAddress: { type: "string" },
    endpoint: { type: "string" },
    blockCount: { type: "integer" },
    firstBlock: { type: "string", format: "date-time" },
    lastBlock: { type: "string", format: "date-time" },
  },
  required: ["ipAddress", "endpoint", "blockCount", "firstBlock", "lastBlock"],
} as const;

const patternSchema = {
  type: "object",
  properties: {
    ipAddress: { type: "string" },
    requestCount: { type: "integer" },
    uniqueEndpoints: { type: "integer" },
    blockRate: { type: "number" },
    avgDuration: { type: ["number", "null"] },
  },
  required: ["ipAddress", "requestCount", "uniqueEndpoints", "blockRate"],
} as const;

const endpointStatSchema = {
  type: "object",
  properties: {
    endpoint: { type: "string" },
    method: { type: "string" },
    totalRequests: { type: "integer" },
    blockedRequests: { type: "integer" },
    blockRate: { type: "number" },
    avgDuration: { type: ["number", "null"] },
  },
  required: [
    "endpoint",
    "method",
    "totalRequests",
    "blockedRequests",
    "blockRate",
  ],
} as const;

const statusCodeStatSchema = {
  type: "object",
  properties: {
    statusCode: { type: "integer" },
    count: { type: "integer" },
    blocked: { type: "integer" },
  },
  required: ["statusCode", "count", "blocked"],
} as const;

const ipStatSchema = {
  type: "object",
  properties: {
    ipAddress: { type: "string" },
    totalRequests: { type: "integer" },
    blockedRequests: { type: "integer" },
    blockRate: { type: "number" },
    uniqueEndpoints: { type: "integer" },
    avgDuration: { type: ["number", "null"] },
    lastRequest: { type: "string", format: "date-time" },
  },
  required: [
    "ipAddress",
    "totalRequests",
    "blockedRequests",
    "blockRate",
    "uniqueEndpoints",
    "lastRequest",
  ],
} as const;

export const analyticsOverviewSchema: FastifySchema = {
  tags: ["analytics"],
  summary: "Get a high-level analytics overview",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: dateRangeQuery,
  },
  response: {
    200: {
      type: "object",
      properties: {
        period: {
          type: "object",
          properties: {
            start: { type: "string", format: "date-time" },
            end: { type: "string", format: "date-time" },
          },
          required: ["start", "end"],
        },
        totalRequests: { type: "integer" },
        blockedRequests: { type: "integer" },
        blockRate: { type: "number" },
        avgResponseTimeMs: { type: "number" },
        topEndpoints: { type: "array", items: topEndpointSchema },
      },
      required: [
        "period",
        "totalRequests",
        "blockedRequests",
        "blockRate",
        "avgResponseTimeMs",
        "topEndpoints",
      ],
    },
    ...commonErrors,
  },
};

export const analyticsEventsSchema: FastifySchema = {
  tags: ["analytics"],
  summary: "List rate limit events",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      limit: { type: "integer", minimum: 1, maximum: 100, default: 50 },
      offset: { type: "integer", minimum: 0, default: 0 },
      isBlocked: { type: "boolean" },
      ...dateRangeQuery,
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        events: { type: "array", items: rateLimitEventSchema },
        totalEvents: { type: "integer" },
        total: { type: "integer" },
      },
      required: ["events", "totalEvents", "total"],
    },
    ...commonErrors,
  },
};

export const analyticsTimeseriesSchema: FastifySchema = {
  tags: ["analytics"],
  summary: "Get request volume over time",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      interval: {
        type: "string",
        enum: ["1m", "5m", "1h", "1d"],
        default: "1h",
      },
      ...dateRangeQuery,
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        interval: { type: "string" },
        buckets: { type: "integer" },
        timeseries: { type: "array", items: timeseriesPointSchema },
      },
      required: ["interval", "buckets", "timeseries"],
    },
    ...commonErrors,
  },
};

export const analyticsTopBlockedSchema: FastifySchema = {
  tags: ["analytics"],
  summary: "Get the most frequently blocked IPs and endpoints",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      limit: { type: "integer", minimum: 1, maximum: 50, default: 10 },
      ...dateRangeQuery,
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        topBlocked: { type: "array", items: blockedEntrySchema },
      },
      required: ["topBlocked"],
    },
    ...commonErrors,
  },
};

export const analyticsPatternsSchema: FastifySchema = {
  tags: ["analytics"],
  summary: "Detect suspicious traffic patterns",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: dateRangeQuery,
  },
  response: {
    200: {
      type: "object",
      properties: {
        totalUniqueIps: { type: "integer" },
        suspiciousPatterns: { type: "array", items: patternSchema },
        burstPatterns: { type: "array", items: patternSchema },
        topTalkers: { type: "array", items: patternSchema },
      },
      required: [
        "totalUniqueIps",
        "suspiciousPatterns",
        "burstPatterns",
        "topTalkers",
      ],
    },
    ...commonErrors,
  },
};

export const analyticsEndpointsSchema: FastifySchema = {
  tags: ["analytics"],
  summary: "Get per-endpoint request statistics",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
      ...dateRangeQuery,
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        endpoints: { type: "array", items: endpointStatSchema },
      },
      required: ["endpoints"],
    },
    ...commonErrors,
  },
};

export const analyticsStatusCodesSchema: FastifySchema = {
  tags: ["analytics"],
  summary: "Get a breakdown of response status codes",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: dateRangeQuery,
  },
  response: {
    200: {
      type: "object",
      properties: {
        statusCodes: { type: "array", items: statusCodeStatSchema },
      },
      required: ["statusCodes"],
    },
    ...commonErrors,
  },
};

export const analyticsIpAddressesSchema: FastifySchema = {
  tags: ["analytics"],
  summary: "Get per-IP request statistics",
  security: bearerAuth,
  querystring: {
    type: "object",
    additionalProperties: false,
    properties: {
      limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
      ...dateRangeQuery,
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        ipAddresses: { type: "array", items: ipStatSchema },
      },
      required: ["ipAddresses"],
    },
    ...commonErrors,
  },
};
