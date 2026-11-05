import type { FastifySchema } from "fastify";
import { authResponseSchema, errorResponses } from "./common";

export const registerSchema: FastifySchema = {
  tags: ["auth"],
  summary: "Register a new user and organization",
  body: {
    type: "object",
    required: [
      "email",
      "password",
      "organizationEmail",
      "organizationName",
      "firstName",
      "lastName",
    ],
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string", minLength: 8 },
      organizationEmail: { type: "string", format: "email" },
      organizationName: { type: "string" },
      firstName: { type: "string" },
      lastName: { type: "string" },
    },
  },
  response: {
    201: authResponseSchema,
    400: errorResponses[400],
  },
};

export const loginSchema: FastifySchema = {
  tags: ["auth"],
  summary: "Log in with email and password",
  body: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string" },
    },
  },
  response: {
    200: authResponseSchema,
    400: errorResponses[400],
  },
};

export const refreshTokenSchema: FastifySchema = {
  tags: ["auth"],
  summary: "Exchange a JWT for a fresh token",
  body: {
    type: "object",
    required: ["token"],
    properties: {
      token: { type: "string" },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        token: { type: "string" },
        expiresIn: { type: "integer", description: "Token lifetime in seconds" },
      },
      required: ["token", "expiresIn"],
    },
    400: errorResponses[400],
  },
};
