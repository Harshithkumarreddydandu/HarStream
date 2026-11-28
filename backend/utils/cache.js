import { createClient } from "redis";

// Redis client for caching
let redisClient = null;
let connecting = null;
let retryAfter = 0;

export async function getRedisClient() {
  if (process.env.NODE_ENV === "test") return null;
  if (redisClient?.isReady) return redisClient;
  if (connecting) return connecting;
  if (Date.now() < retryAfter) return null;
  connecting = connectRedis().finally(() => { connecting = null; });
  return connecting;
}

async function connectRedis() {
  try {
    const client = createClient({
      url: process.env.REDIS_URL || "redis://localhost:6379",
      socket: { reconnectStrategy: false, connectTimeout: 2000 },
    });

    client.on("error", () => {});
    await client.connect();
    redisClient = client;
    console.log("✅ Redis connected successfully");
    return redisClient;
  } catch (error) {
    retryAfter = Date.now() + 5000;
    return null;
  }
}

// Cache middleware for Express routes
export function cacheMiddleware(ttl = 300) {
  return async (req, res, next) => {
    try {
      const client = await getRedisClient();
      if (!client) return next();

      const key = `cache:${req.originalUrl}:${req.user?.id || "anonymous"}`;

      // Try to get from cache
      const cached = await client.get(key);
      if (cached) {
        return res.json(JSON.parse(cached));
      }

      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json method to cache response
      res.json = function (data) {
        // Cache the response
        if (res.statusCode === 200) client.setEx(key, ttl, JSON.stringify(data)).catch(() => {});
        return originalJson(data);
      };

      next();
    } catch (error) {
      next(); // Continue without caching if Redis fails
    }
  };
}

// Invalidate cache by pattern
export async function invalidateCache(pattern) {
  try {
    const client = await getRedisClient();
    if (!client) return;

    for await (const keys of client.scanIterator({ MATCH: pattern })) {
      if (keys.length) await client.del(keys);
    }
  } catch (error) {
    // Ignore cache invalidation errors
  }
}

// Get cached value
export async function getCached(key) {
  try {
    const client = await getRedisClient();
    if (!client) return null;
    const cached = await client.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    return null;
  }
}

// Set cached value
export async function setCached(key, value, ttl = 300) {
  try {
    const client = await getRedisClient();
    if (!client) return;
    await client.setEx(key, ttl, JSON.stringify(value));
  } catch (error) {
    // Ignore
  }
}

// Delete cached value
export async function deleteCached(key) {
  try {
    const client = await getRedisClient();
    if (!client) return;
    await client.del(key);
  } catch (error) {
    // Ignore
  }
}

// Close Redis connection
export async function closeRedis() {
  if (redisClient && redisClient.isOpen) {
    await redisClient.quit();
    redisClient = null;
    console.log("🔌 Redis connection closed");
  }
}

