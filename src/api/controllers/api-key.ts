import {
  parseWhereQueryForListApiKeys,
  validateRateLimitOverride,
} from "../../helpers/api-key";
import type {
  ListKeysInterface,
  CreateKeyInput,
  UpdateKeyInput,
} from "../../interfaces/api-key";
import ApiKeyRepo from "../../database/repositories/api-keys";
import { db } from "../../config/database";
import { tenants } from "../../database/models";
import { eq } from "drizzle-orm";
import { createHash, randomBytes } from "crypto";
import {
  BadRequestError,
  InternalServerError,
  ResourceNotFoundError,
} from "../../error";
import Redis from "../../services/redis";
import config from "../../config/env";

const apiKeyRepository = new ApiKeyRepo(db());
const redis = new Redis(config.redis);

export async function listKeys(data: ListKeysInterface, userId: number) {
  const queryOptions = parseWhereQueryForListApiKeys(data, userId);
  const { keys, count } = await apiKeyRepository.listAndCountKeys(queryOptions);

  const safeKeys = keys.map((key) => {
    const { keyHash, ...safeKey } = key;
    return safeKey;
  });

  const totalPages = Math.ceil(count / queryOptions.limit);
  const hasMore = queryOptions.page < totalPages;

  return {
    keys: safeKeys,
    pagination: {
      total: count,
      limit: queryOptions.limit,
      page: queryOptions.page,
      hasMore,
      nextPage: hasMore ? queryOptions.page + 1 : null,
      totalPages,
    },
  };
}

export async function createKey(
  data: CreateKeyInput,
  userId: number,
  tenantId: string,
) {
  const {
    name,
    description,
    keyPrefix,
    scopes = ["read"],
    rateLimitOverride,
    expiresAt,
    metadata,
    ipAllowlist,
  } = data;

  const keySuffix = randomBytes(24).toString("base64url"); // 32 chars
  const apiKey = `${keyPrefix ?? "sk_live_"}${keySuffix}`;
  const keyHash = createHash("sha256").update(apiKey).digest("hex");

  const existing = await apiKeyRepository.getValidApiKeyByUserIdAndName(
    userId,
    name,
  );

  if (existing) {
    throw new BadRequestError("API key with this name already exists");
  }

  const [tenant] = await db()
    .select({ plan: tenants.plan, strategy: tenants.strategy })
    .from(tenants)
    .where(eq(tenants.id, tenantId));

  validateRateLimitOverride(rateLimitOverride, tenant?.plan ?? "free");

  const newKey = await db().transaction(async (transaction) => {
    const inserted = await apiKeyRepository.createApiKey(
      {
        name,
        keyHash,
        keyPrefix: data.keyPrefix ?? "sk_live_",
        userId,
        tenantId,
        ...(description && { description }),
        ...(scopes && { scopes }),
        ...(rateLimitOverride && { rateLimitOverride }),
        ...(ipAllowlist && { ipAllowlist }),
        ...(metadata && { metadata }),
      },
      transaction,
    );
    await redis.client.setex(
      `key:${keyHash}`,
      3600, // 1 hour TTL (refreshed on use)
      JSON.stringify({
        id: inserted!.id,
        userId,
        tenantId,
        plan: tenant?.plan ?? "free",
        strategy: tenant?.strategy ?? "fixed_window",
        scopes,
        rateLimitOverride,
        expiresAt: expiresAt ?? null,
        revokedAt: null,
      }),
    );

    return inserted;
  });
  if (!newKey) {
    throw new InternalServerError("Failed to create API key");
  }

  return {
    apiKey,
    keyId: newKey.id,
    name: newKey.name,
    description: newKey.description,
    scopes: newKey.scopes,
    rateLimitOverride: newKey.rateLimitOverride,
    expiresAt: newKey.expiresAt,
    createdAt: newKey.createdAt,
    isActive: true,
  };
}

export async function updateKey(
  keyId: number,
  userId: number,
  tenantId: string,
  data: UpdateKeyInput,
) {
  const existing = await apiKeyRepository.getApiKeyById(keyId);
  if (!existing) throw new BadRequestError("API key not found");

  if (existing.userId !== userId)
    throw new BadRequestError("Not authorized to update this key");

  if (data.name) {
    const duplicateKey = await apiKeyRepository.findApiKey({
      data: { userId, name: data.name },
    });
    if (duplicateKey)
      throw new BadRequestError("A key with this name already exists");
  }

  if (data.rateLimitOverride) {
    const [tenant] = await db()
      .select({ plan: tenants.plan })
      .from(tenants)
      .where(eq(tenants.id, tenantId));

    validateRateLimitOverride(data.rateLimitOverride, tenant?.plan ?? "free");
  }

  const updated = await apiKeyRepository.updateApiKey(keyId, data);
  return updated;
}

export async function deleteKey(keyId: number, userId: number) {
  const existing = await apiKeyRepository.getApiKeyById(keyId);
  if (!existing) throw new ResourceNotFoundError("API key not found");

  if (existing.userId !== userId)
    throw new BadRequestError("Not authorized to delete this key");
  if (existing.revokedAt) throw new BadRequestError("Key already deleted");

  const deleted = await apiKeyRepository.deleteApiKeyById(keyId);
  await redis.client.del(`key:${existing.keyHash}`);

  return deleted;
}

export async function getKeyById(keyId: number, userId: number) {
  const key = await apiKeyRepository.getApiKeyByIdAndUserId(keyId, userId);
  if (!key) {
    throw new ResourceNotFoundError("API key not found");
  }
  const { keyHash, ...safeKey } = key;
  return safeKey;
}
