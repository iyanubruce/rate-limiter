const errorSchema = (name: string, statusCode: number) => ({
  type: "object",
  properties: {
    error: { type: "boolean", example: true },
    name: { type: "string", example: name },
    message: { type: "string" },
    statusCode: { type: "integer", example: statusCode },
    data: { type: ["object", "null"], additionalProperties: true },
    timestamp: { type: "string", format: "date-time" },
  },
  required: ["error", "name", "message", "statusCode", "timestamp"],
});

export const errorSchemas = {
  $id: "errors",
  type: "object",
  $defs: {
    badRequest: errorSchema("bad request", 400),
    unauthorized: errorSchema("not authenticated", 401),
    forbidden: errorSchema("not authorized", 403),
    notFound: errorSchema("not found", 404),
    conflict: errorSchema("conflict", 409),
    internalServerError: errorSchema("internal server error", 500),
  },
};
