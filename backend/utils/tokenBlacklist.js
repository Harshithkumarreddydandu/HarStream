import { getRedisClient } from "./cache.js";

const memoryBlacklist = new Map();

// token: string, expiresAt: epoch ms
export async function addTokenToBlacklist(token, expiresAt) {
  if (!token || !expiresAt) return false;
  const ttlSeconds = Math.ceil((expiresAt - Date.now()) / 1000);
  if (ttlSeconds <= 0) return true; // Already expired

  try {
    const client = await getRedisClient();
    if (client) {
      await client.setEx(`blacklist:${token}`, ttlSeconds, "1");
      return true;
    }
  } catch (err) {
    // Fallback to memory
  }

  memoryBlacklist.set(token, expiresAt);
  return true;
}

export async function isTokenBlacklisted(token) {
  if (!token) return false;

  try {
    const client = await getRedisClient();
    if (client) {
      const exists = await client.get(`blacklist:${token}`);
      if (exists) return true;
    }
  } catch (err) {
    // Fallback to memory
  }

  const exp = memoryBlacklist.get(token);
  if (!exp) return false;

  if (Date.now() > exp) {
    memoryBlacklist.delete(token);
    return false;
  }

  return true;
}

export function cleanupBlacklist() {
  const now = Date.now();
  for (const [token, exp] of memoryBlacklist.entries()) {
    if (now > exp) memoryBlacklist.delete(token);
  }
}

// Periodic cleanup for fallback store
setInterval(cleanupBlacklist, 1000 * 60 * 10).unref();

export default {
  addTokenToBlacklist,
  isTokenBlacklisted,
  cleanupBlacklist,
};

