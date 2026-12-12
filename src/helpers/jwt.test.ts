import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";

import config from "@/config/env";
import JWT from "./jwt";

describe("JWT", () => {
  it("encodes and verifies a payload", () => {
    const token = JWT.encode({ id: 1, tenantId: "org_test" });
    const decoded = JWT.verify(token);

    expect(decoded).toMatchObject({ id: 1, tenantId: "org_test" });
  });

  it("decodes a token without verifying it", () => {
    const token = JWT.encode({ id: 2, email: "test@example.com" });

    expect(JWT.decode(token)).toMatchObject({
      id: 2,
      email: "test@example.com",
    });
  });

  it("rejects an invalid token", () => {
    expect(() => JWT.verify("not-a-token")).toThrow();
  });

  it("rejects an expired token", () => {
    const token = jwt.sign({ id: 1 }, config.jwt.secret, { expiresIn: -1 });

    expect(() => JWT.verify(token)).toThrow();
  });
});
