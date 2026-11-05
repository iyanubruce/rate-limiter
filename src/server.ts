import type RedisClient from "./services/redis";
import type { DatabaseClient } from "./config/database";
import { websocketHandlers } from "./websocket/native";
import config from "./config/env";
import logger from "./utils/logger";
import type { ServerWebSocket } from "bun";
import type { WebSocketData } from "./websocket/native";
import buildApp from "./helpers/server";

export async function createBunServer(
  redisClient: RedisClient,
  dbClient: DatabaseClient,
) {
  const app = await buildApp(redisClient, dbClient);

  return Bun.serve({
    port: config.server.port ?? 3000,
    hostname: "0.0.0.0",

    async fetch(req, server) {
      const url = new URL(req.url);

      // WebSocket endpoints
      if (
        url.pathname === "/ws" ||
        url.pathname === "/ws/events" ||
        url.pathname === "/ws/metrics"
      ) {
        if (server.upgrade(req)) {
          return; // upgrade successful → Bun calls websocket handlers
        }
        return new Response("WebSocket upgrade failed", { status: 400 });
      }

      try {
        const headers = Object.fromEntries(req.headers);
        delete headers["content-length"];

        if (url.pathname.startsWith("/docs")) {
          delete headers["if-none-match"];
          delete headers["if-modified-since"];
        }

        const payload = req.body
          ? Buffer.from(await req.arrayBuffer())
          : undefined;

        const injected = await app.inject({
          url: req.url,
          method: req.method as any,
          headers,
          query: Object.fromEntries(url.searchParams),
          payload,
        });

        return new Response(injected.rawPayload, {
          status: injected.statusCode,
          headers: injected.headers as Record<string, string>,
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err : String(err);
        logger.error(
          `Fastify handler crashed: \n ${JSON.stringify(errorMsg, null, 2)}`,
        );
        return new Response(
          JSON.stringify({ error: "Internal server error" }),
          { status: 500, headers: { "Content-Type": "application/json" } },
        );
      }
    },

    websocket: {
      open(ws) {
        // const url = new URL(ws.url);
        // ws.data.pathname = url.pathname;
        websocketHandlers.onOpen(
          ws as unknown as ServerWebSocket<WebSocketData>,
          redisClient,
          dbClient,
        );
      },
      message(ws, msg) {
        websocketHandlers.onMessage(
          ws as unknown as ServerWebSocket<WebSocketData>,
          msg,
          redisClient,
          dbClient,
        );
      },
      close(ws, code, reason) {
        websocketHandlers.onClose(
          ws as unknown as ServerWebSocket<WebSocketData>,
          code,
          reason,
        );
      },
    },
  });
}
