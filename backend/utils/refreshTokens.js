import crypto from "crypto";
import { getRedisClient } from "./cache.js";

const refreshStore = new Map();

export async function createRefreshToken(userId, ttlMs = 1000 * 60 * 60 * 24 * 30) {
  // 30 days
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + ttlMs;
  const ttlSeconds = Math.ceil(ttlMs / 1000);

  try {
    const client = await getRedisClient();
    if (client) {
      const data = JSON.stringify({ userId, expiresAt });
      await client.multi()
        .setEx(`refresh:${token}`, ttlSeconds, data)
        .sAdd(`user_refreshes:${userId}`, token)
        .expire(`user_refreshes:${userId}`, ttlSeconds)
        .exec();
      return { token, expiresAt };
    }
  } catch (err) {
    // Fallback to memory
  }

  refreshStore.set(token, { userId, expiresAt });
  return { token, expiresAt };
}

export async function consumeRefreshToken(token) {
  if (!token) return null;

  const memoryEntry = refreshStore.get(token);
  refreshStore.delete(token);

  try {
    const client = await getRedisClient();
    if (client) {
      const raw = await client.getDel(`refresh:${token}`);
      if (raw) {
        const entry = JSON.parse(raw);
        await client.sRem(`user_refreshes:${entry.userId}`, token).catch(() => {});
        return entry.expiresAt > Date.now() ? entry.userId : null;
      }
    }
  } catch (err) {
    // Fallback to memory
  }

  return memoryEntry && memoryEntry.expiresAt > Date.now() ? memoryEntry.userId : null;
}

export async function revokeRefreshToken(token) {
  if (!token) return false;
  const removedFromMemory = refreshStore.delete(token);

  try {
    const client = await getRedisClient();
    if (client) {
      const raw = await client.getDel(`refresh:${token}`);
      if (raw) {
        const entry = JSON.parse(raw);
        if (entry?.userId) {
          await client.sRem(`user_refreshes:${entry.userId}`, token);
        }
        return true;
      }
    }
  } catch (err) {
    // Fallback to memory
  }

  return removedFromMemory;
}

export async function revokeAllForUser(userId) {
  try {
    const client = await getRedisClient();
    if (client) {
      const tokens = await client.sMembers(`user_refreshes:${userId}`);
      if (tokens && tokens.length > 0) {
        const keys = tokens.map((t) => `refresh:${t}`);
        await client.del(keys);
      }
      await client.del(`user_refreshes:${userId}`);
    }
  } catch (err) {
    // Fallback to memory
  }

  for (const [token, entry] of refreshStore.entries()) {
    if (entry.userId === userId) refreshStore.delete(token);
  }
}

export default {
  createRefreshToken,
  consumeRefreshToken,
  revokeRefreshToken,
  revokeAllForUser,
};

