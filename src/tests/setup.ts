import { vi } from "vitest";

vi.stubEnv("NODE_ENV", "test");
vi.stubEnv("DOTENV_CONFIG_QUIET", "true");
vi.stubEnv("JWT_SECRET", "test-jwt-secret");
vi.stubEnv("JWT_EXPIRES_IN", "3600");
vi.stubEnv("REDIS_HOST", "localhost");
vi.stubEnv("REDIS_PORT", "6379");
vi.stubEnv("REDIS_PASSWORD", "");
vi.stubEnv("REDIS_DB", "0");
vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_dummy");
vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_test_dummy");
vi.stubEnv("GROQ_API_KEY", "groq_test_dummy");

vi.mock("ioredis", () => {
  // `call` backs rate-limit-redis's RedisStore, which speaks to Redis via
  // SCRIPT LOAD / EVALSHA. It must return a well-formed reply or RedisStore
  // throws. Always report a fresh, unlimited window so tests never get
  // rate-limited.
  const call = vi.fn((...args: string[]) => {
    const command = String(args[0]).toUpperCase();
    if (command === "SCRIPT") {
      return Promise.resolve("0".repeat(40));
    }
    if (command === "EVALSHA") {
      return Promise.resolve([1, 60_000]);
    }
    return Promise.resolve(null);
  });

  class RedisMock {
    call = call;
    set = vi.fn(() => Promise.resolve("OK"));
    get = vi.fn(() => Promise.resolve(null));
    del = vi.fn(() => Promise.resolve(1));
    expire = vi.fn(() => Promise.resolve(1));
    hset = vi.fn(() => Promise.resolve(1));
    hget = vi.fn(() => Promise.resolve(null));
    hdel = vi.fn(() => Promise.resolve(1));
    incr = vi.fn(() => Promise.resolve(1));
    decr = vi.fn(() => Promise.resolve(0));
    script = vi.fn(() => Promise.resolve("0".repeat(40)));
    evalsha = vi.fn(() => Promise.resolve([1, 60_000]));
    eval = vi.fn(() => Promise.resolve([1, 60_000]));
    ping = vi.fn(() => Promise.resolve("PONG"));
    quit = vi.fn(() => Promise.resolve("OK"));
    disconnect = vi.fn();
    on = vi.fn();
    once = vi.fn();
    off = vi.fn();
    pipeline = vi.fn(() => ({
      del: vi.fn(),
      exec: vi.fn(() => Promise.resolve([])),
    }));
    defineCommand = vi.fn((name: string) => {
      (this as Record<string, unknown>)[name] = vi.fn(
        (...args: unknown[]) => {
          const callback = args[args.length - 1];
          const result = [1, 60_000];
          if (typeof callback === "function") {
            callback(null, result);
            return;
          }
          return Promise.resolve(result);
        },
      );
    });
  }

  return { default: RedisMock };
});
