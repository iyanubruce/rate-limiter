import { vi } from "vitest";

import buildApp from "@/helpers/server";
import { mockDb } from "@/config/__mocks__/database";
import RedisClient from "@/services/redis";

export function createTestRedisClient() {
  return new RedisClient({
    host: "localhost",
    port: 6379,
  });
}

export function createTestDbClient() {
  return {
    connect: vi.fn(),
    disconnect: vi.fn(),
    ping: vi.fn(async () => true),
    query: vi.fn(),
    transaction: vi.fn(),
    getDb: () => mockDb,
    db: mockDb,
  };
}

export async function createTestApp() {
  const app = await buildApp(
    createTestRedisClient() as any,
    createTestDbClient() as any,
  );
  await app.ready();
  return app;
}
