import { beforeEach, vi } from "vitest";
import { mockDeep, mockReset } from "vitest-mock-extended";

export const mockDb = mockDeep<any>();

export const db = vi.fn(() => mockDb);

const createClient = () => ({
  connect: vi.fn(),
  disconnect: vi.fn(),
  ping: vi.fn(async () => true),
  query: vi.fn(),
  transaction: vi.fn(),
  getDb: () => mockDb,
  db: mockDb,
});

export const initDb = vi.fn(createClient);

export const getDbClient = vi.fn(createClient);

export class DatabaseClient {
  public readonly db = mockDb;

  async connect() {}
  async disconnect() {}
  getDb() {
    return mockDb;
  }
}

beforeEach(() => {
  mockReset(mockDb);
});
