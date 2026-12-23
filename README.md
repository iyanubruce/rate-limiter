# RateLimitr

**Rate limit anything. In real time.**

RateLimitr is a multi-tenant rate limiting platform that gives you full control over how your API is consumed. Four strategies, plan-based pricing with Stripe billing, real-time analytics on TimescaleDB, and live metrics over WebSocket. Built for SaaS companies that need to throttle, monitor, and bill for API usage at scale.

- **Backend repository** → [github.com/iyanubruce/rate-limiter](https://github.com/iyanubruce/rate-limiter)
- **Frontend repository** → [github.com/iyanubruce/RateLimiter-Frontend](https://github.com/iyanubruce/RateLimiter-Frontend)

---

## Table of Contents

- [Getting Started](#getting-started)
- [Authentication](#authentication)
- [API Keys](#api-keys)
- [Rate Limit Check](#rate-limit-check)
- [Rate Limiting Strategies](#rate-limiting-strategies)
- [WebSocket Stream](#websocket-stream)
- [Analytics](#analytics)
- [AI Analytics Assistant](#ai-analytics-assistant)
- [Alerts & Webhooks](#alerts--webhooks)
- [Billing](#billing)
- [Rate Limit Headers](#rate-limit-headers)
- [Error Codes](#error-codes)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Architecture](#architecture)

---

## Getting Started

Sign up at `https://yourapp.com/auth/register` and you'll receive a **tenant ID** and can create your first **API key** from the dashboard.

Rate limit check requests and WebSocket authentication use your API key in the `x-api-key` header. Admin API requests use the JWT bearer token returned by register/login. All rate limits and analytics are scoped to your tenant.

**Quick start:**

```bash
# Register your account
curl -X POST https://yourapp.com/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"yourpassword","firstName":"John","lastName":"Doe","organizationName":"My Company","organizationEmail":"billing@mycompany.com"}'

# Login
curl -X POST https://yourapp.com/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"yourpassword"}'
```

---

## Authentication

The Admin API uses JWT bearer tokens for authentication.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Create account. Body: `{ email, password, firstName, lastName, organizationName, organizationEmail }`. Returns `{ user, token }` |
| POST | `/auth/login` | Login. Body: `{ email, password }`. Returns `{ user, token }` |
| POST | `/auth/refresh` | Refresh JWT. Body: `{ token }`. Returns `{ token, expiresIn }` |
Include the token in all authenticated requests:

```
Authorization: Bearer <your_jwt_token>
```

The token contains `id`, `tenantId`, `email`, and `role`.

---

## API Keys

Create and manage API keys from the dashboard or programmatically. Keys are the credentials your users send in the `x-api-key` header when calling the rate limit check endpoint.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api-keys/keys` | Create a key. Body: `{ name, scopes?, rateLimitOverride?, expiresAt?, description?, keyPrefix?, ipAllowlist?, metadata? }` |
| GET | `/api-keys/keys` | List keys. Query: `?limit&page&status&search` (`status`: `active`, `revoked`, or `all`) |
| GET | `/api-keys/keys/:keyId` | Get a single key |
| PATCH | `/api-keys/keys/:keyId` | Update key name, description, scopes, or rate limit override |
| DELETE | `/api-keys/keys/:keyId` | Delete a key (removes it from the database and clears its Redis cache entry) |

**Scopes:** `read`, `write`, `admin`

**Rate limit override** — set per-key limits that override the tenant defaults:

```json
{
  "requestsPerSecond": 500,
  "burstSize": 100,
  "windowMs": 60000,
  "strategy": "token-bucket"
}
```

The full API key value (`sk_live_...`) is returned once on creation. Store it securely.

---

## Rate Limit Check

The traffic service processes rate limit decisions on its own port (`TRAFFIC_PORT`, default `3001`). This is the endpoint your application calls on every request.

```
POST https://api.yourapp.com/api/v1/check
Headers:
  x-api-key: <your_api_key>
  Content-Type: application/json
```

**Request body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `tenantId` | string | yes | Your tenant ID from the dashboard |
| `identifier` | string | yes | Unique ID for the entity being rate-limited (user ID, IP, session, etc.) |
| `endpoint` | string | no | The endpoint being accessed — logged for analytics |
| `method` | string | no | HTTP method — logged for analytics |
| `strategy` | string | no | Override strategy: `fixed_window`, `token_bucket`, `leaky_bucket`, or `sliding_window`. Falls back to your plan default |
| `weight` | integer | no | Cost of this request (default: 1). A weight of 5 counts as 5 requests |

**200 — Allowed:**

```json
{
  "allowed": true,
  "remaining": 42,
  "resetAt": 1718000000,
  "limit": 100,
  "strategy": "token_bucket"
}
```

**429 — Rate Limited:**

```json
{
  "allowed": false,
  "remaining": 0,
  "resetAt": 1718000060,
  "limit": 100,
  "strategy": "token_bucket",
  "retryAfter": 45
}
```

**cURL example:**

```bash
curl -X POST https://api.yourapp.com/api/v1/check \
  -H "x-api-key: sk_live_abc123def456" \
  -H "Content-Type: application/json" \
  -d '{"tenantId":"org_xxx","identifier":"user:123","endpoint":"/api/users","method":"GET"}'
```

**JavaScript example:**

```javascript
const response = await fetch("https://api.yourapp.com/api/v1/check", {
  method: "POST",
  headers: {
    "x-api-key": "sk_live_abc123def456",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    tenantId: "org_xxx",
    identifier: "user:123",
    endpoint: "/api/users",
    method: "GET",
  }),
});

const data = await response.json();

if (response.status === 429) {
  const retryAfter = data.retryAfter;
  console.log(`Rate limited. Retry in ${retryAfter}s`);
  setTimeout(() => retryRequest(), retryAfter * 1000);
} else {
  console.log(`Allowed. ${data.remaining}/${data.limit} remaining`);
}
```

**Python example:**

```python
import requests

response = requests.post(
    "https://api.yourapp.com/api/v1/check",
    headers={"x-api-key": "sk_live_abc123def456"},
    json={
        "tenantId": "org_xxx",
        "identifier": "user:123",
        "endpoint": "/api/users",
        "method": "GET",
    },
)

data = response.json()
if response.status_code == 429:
    print(f"Rate limited. Retry in {data['retryAfter']}s")
else:
    print(f"Allowed. {data['remaining']}/{data['limit']} remaining")
```

---

## Rate Limiting Strategies

Four algorithms implemented as atomic Lua scripts running in Redis. Strategy selection depends on your plan.

| Strategy | Plans | Behavior |
|----------|-------|----------|
| `fixed_window` | Free, Pro, Enterprise | Counts requests in a fixed time window (e.g., 1000 per minute). Resets at the boundary. Simple and predictable |
| `token_bucket` | Pro, Enterprise | Tokens refill at a configurable rate. Allows bursts up to bucket capacity. Smooths traffic over time |
| `leaky_bucket` | Pro, Enterprise | Processes requests at a constant rate. Excess is queued and processed as capacity frees up |
| `sliding_window` | Enterprise | Evaluates request count over a rolling time window using data from the previous window. No boundary spikes |

**Strategy resolution order:**
1. Request body `strategy` field
2. Per-key `rateLimitOverride.strategy` (set in dashboard)
3. Tenant's default strategy

---

## WebSocket Stream

Connect to the real-time event stream to monitor rate limit decisions, metrics, and alerts as they happen.

```
wss://api.yourapp.com/ws
```

**Protocol:**

1. **Connect** — server responds with available channels

```json
{ "type": "connected", "availableChannels": ["events", "metrics", "alerts", "blocks"] }
```

2. **Authenticate** — send your API key

```json
{ "type": "authenticate", "apiKey": "sk_live_abc123def456" }
```

Response: `{ "type": "authenticated", "timestamp": 1718000000 }`

3. **Subscribe** to channels

```json
{ "type": "subscribe", "channels": ["events", "metrics"] }
```

Response: `{ "type": "subscribed", "channels": ["events", "metrics"], "timestamp": 1718000000 }`

4. **Receive real-time events**

**Events channel** — every rate limit decision:
```json
{
  "type": "block",
  "data": {
    "identifier": "user:123",
    "endpoint": "/api/resource",
    "strategy": "token_bucket",
    "remaining": 0
  },
  "timestamp": 1718000000
}
```

**Metrics channel** — every 5 seconds:
```json
{
  "type": "metrics",
  "data": {
    "connectedClients": 12,
    "usedMemory": "2.5M",
    "totalCommandsProcessed": 104200,
    "instantaneousOpsPerSec": 340,
    "uptime": 7
  },
  "timestamp": 1718000000
}
```

5. **Keep alive** — send pings

```json
{ "type": "ping" }  →  { "type": "pong", "timestamp": 1718000000 }
```

**JavaScript example:**

```javascript
const ws = new WebSocket("wss://api.yourapp.com/ws");

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  console.log(msg.type, msg);
};

ws.onopen = () => {
  ws.send(JSON.stringify({ type: "authenticate", apiKey: "sk_live_abc123def456" }));
  ws.send(JSON.stringify({ type: "subscribe", channels: ["events", "metrics"] }));
};
```

---

## Analytics

Every rate limit check is queued via BullMQ and stored in a TimescaleDB hypertable. Query usage patterns, blocked requests, and traffic trends.

All analytics endpoints require JWT auth. Results are scoped to the tenant in your token. Common query parameters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `startDate` | string | Date (`YYYY-MM-DD`) — start of range (default: 24h ago) |
| `endDate` | string | Date (`YYYY-MM-DD`) — end of range (default: now) |
| `limit` | integer | Results per page (on endpoints that return lists) |
| `offset` | integer | Pagination offset (on `/analytics/events`) |

| Method | Endpoint | Returns |
|--------|----------|---------|
| GET | `/analytics/overview` | `{ totalRequests, blockedRequests, blockRate, avgResponseTimeMs, topEndpoints }` |
| GET | `/analytics/events` | Paginated rate limit events |
| GET | `/analytics/timeseries` | Time-bucketed request counts (for charts). Query: `?interval=1m|5m|1h|1d` |
| GET | `/analytics/top-blocked` | Most-blocked IPs and endpoints |
| GET | `/analytics/patterns` | Suspicious traffic patterns, burst detection, top talkers |
| GET | `/analytics/endpoints` | Per-endpoint stats: total, blocked, block rate, avg duration |
| GET | `/analytics/status-codes` | Status code distribution |
| GET | `/analytics/ip-addresses` | Per-IP stats: requests, blocks, block rate, unique endpoints |

---

## AI Analytics Assistant

Ask a natural-language question about your traffic and get an answer backed by your tenant's analytics data. The assistant uses tool calling (Groq) to select and run the appropriate analytics queries, then summarizes the results.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ai/analytics` | Body: `{ question }` (1–500 chars). Requires JWT auth. Returns `{ answer, data }` |

**Example:**

```bash
curl -X POST https://yourapp.com/ai/analytics \
  -H "Authorization: Bearer <your_jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{"question":"What were my most blocked endpoints last week?"}'
```

Requires `GROQ_API_KEY`. The model can be configured with `AI_MODEL` (default: `openai/gpt-oss-120b`).

---

## Alerts & Webhooks

All routes below require JWT auth.

**Alerts** (`channel`: `email`, `webhook`, `slack`, `discord`; `type`: `quota_warning`, `rate_limit_exceeded`, `api_key_expiring`, `error_rate_spike`):

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/alerts` | List alerts for the current tenant. Query: `?limit&offset&isActive` |
| POST | `/v1/alerts` | Create an alert. Body: `{ name, channel, type, threshold, config?, isActive? }` |
| PUT | `/v1/alerts/:alertId` | Update an alert |
| DELETE | `/v1/alerts/:alertId` | Delete an alert |

**Webhooks** (`events`: `quota_warning`, `rate_limit_exceeded`, `api_key_expiring`, `error_rate_spike`, `strategy_changed`):

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/webhooks` | List webhooks. Query: `?limit&offset&isActive` |
| POST | `/v1/webhooks` | Create a webhook. Body: `{ url, events, secret?, headers?, isActive? }` |
| PUT | `/v1/webhooks/:webhookId` | Update a webhook |
| DELETE | `/v1/webhooks/:webhookId` | Delete a webhook |
| POST | `/v1/webhooks/:webhookId/test` | Send a test payload to the webhook URL |

---

## Billing

Upgrade your plan via Stripe Checkout.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/tenants/upgrade` | Body: `{ plan: "pro" | "enterprise" }`. Returns `{ url, sessionId }` — redirect to Stripe |

**Plan tiers:**

| Plan | Strategies | Price |
|------|-----------|-------|
| Free | `fixed_window` | $0 |
| Pro | `fixed_window`, `token_bucket`, `leaky_bucket` | $29/month |
| Enterprise | All four strategies | Custom |

After successful Stripe payment, the webhook handler (`POST /webhooks/stripe/`) updates your plan and invalidates the Redis cache so new limits apply immediately.

---

## Rate Limit Headers

Check responses include these headers:

| Header | Description |
|--------|-------------|
| `X-RateLimit-Limit` | Max requests in the current window |
| `X-RateLimit-Remaining` | Requests remaining in this window |
| `Retry-After` | Seconds to wait (only on 429 responses) |

The reset time is returned as `resetAt` in the JSON response body.

---

## Error Codes

| Code | Meaning |
|------|---------|
| 400 | Invalid request — check your body fields |
| 401 | Bad, missing, or revoked API key, or the key belongs to another tenant |
| 403 | Forbidden — invalid or insufficient credentials on protected admin endpoints |
| 404 | Resource not found |
| 429 | Rate limit exceeded — use `Retry-After` to back off |

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3000 | Admin API port |
| `HOST` | 0.0.0.0 | Admin API bind host |
| `NODE_ENV` | development | Environment (`development`, `production`, `staging`, `test`) |
| `CORS_ORIGINS` | * | Allowed CORS origins |
| `TRAFFIC_PORT` | 3001 | Traffic service port |
| `DB_HOST` / `DB_PORT` | localhost / 5432 | PostgreSQL host and port |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | ratelimitr / iyanuoluwa / mySecretPassword | Database credentials |
| `DB_MAX` / `DB_IDLE_TIMEOUT_MILLIS` / `DB_CONNECTION_TIMEOUT_MILLIS` | 20 / 30000 / 2000 | Connection pool settings |
| `REDIS_HOST` / `REDIS_PORT` | localhost / 6379 | Redis host and port |
| `REDIS_PASSWORD` / `REDIS_DB` | — / 0 | Redis password and database index |
| `JWT_SECRET` | secret | JWT signing key |
| `JWT_EXPIRES_IN` | 3600 | JWT lifetime in seconds |
| `DEFAULT_STRATEGY` | token_bucket | Default rate-limiting strategy |
| `DEFAULT_QUOTA` | 1000 | Default request quota |
| `DEFAULT_WINDOW` | 60 | Default window length in seconds |
| `CIRCUIT_BREAKER_THRESHOLD` / `CIRCUIT_BREAKER_TIMEOUT` | 5 / 60000 | Circuit breaker failure threshold and reset timeout (ms) |
| `STRIPE_SECRET_KEY` | — | Stripe API key |
| `STRIPE_WEBHOOK_SECRET` | — | Stripe webhook signing secret |
| `STRIPE_PRICE_PRO` | pro | Stripe price ID for Pro plan |
| `STRIPE_PRICE_ENTERPRISE` | — | Stripe price ID for Enterprise plan |
| `STRIPE_SUCCESS_URL` / `STRIPE_CANCEL_URL` | https://example.com/success / https://example.com/cancel | Stripe Checkout redirect URLs |
| `QUOTA_WARNING_THRESHOLD` | 80 | Remaining-quota percentage that triggers a warning alert |
| `GROQ_API_KEY` | — | Groq API key for the AI analytics assistant |
| `AI_MODEL` | openai/gpt-oss-120b | Groq model used by the AI assistant |
| `LOG_LEVEL` | info | Log level |
| `PRETTY_LOGS` | false | Enable pretty console logging |

> **Note:** `docker-compose.yml` maps PostgreSQL to host port `5433` and Redis to `6380`, so set `DB_PORT=5433` and `REDIS_PORT=6380` when using it.

---

## Scripts

```bash
bun install              # Install dependencies
bun run dev:admin        # Start admin API (hot-reload)
bun run start:admin      # Run migrations and start admin API
bun run dev:traffic      # Start traffic service (hot-reload)
bun run start:traffic    # Start traffic service
bun run dev:consumers    # Start BullMQ worker (hot-reload)
bun run db:generate      # Generate migration from schema diff
bun run db:migrate       # Apply pending migrations
bun run db:push          # Push schema directly (dev only)
bun run db:studio        # Drizzle Studio GUI
bun run db:seed          # Seed the database
bun run db:seed:clean    # Clean and reseed the database
bun run typecheck        # Run TypeScript type checking
bun run test             # Run tests in watch mode
bun run test:run         # Run tests once
bun run test:coverage    # Run tests with coverage
```

---

## Architecture

```
Client → Admin API (Fastify) ──┬── Redis (Lua rate limit scripts)
                               ├── PostgreSQL + TimescaleDB
                               └── BullMQ → Worker → TimescaleDB

Client → Traffic (Bun HTTP) ──── Redis (Lua scripts)
                                └── PostgreSQL (key lookup)
```

| Component | Choice |
|-----------|--------|
| Runtime | Bun |
| Admin API | Fastify + TypeScript |
| Traffic handler | Bun native HTTP |
| Database | PostgreSQL + TimescaleDB |
| Cache | Redis (ioredis) |
| Rate limiting | Lua scripts in Redis (EVALSHA) |
| Queue | BullMQ |
| Billing | Stripe |
| Auth | JWT + bcrypt |
| ORM | Drizzle ORM |
| Validation | Zod |
| Logging | Winston |
| Docs | Swagger (`/docs`) |
| WebSocket | Bun native (`ws://`) |
