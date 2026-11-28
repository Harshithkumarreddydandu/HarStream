import http from "http";
import app from "./app.js";
import { setupWebSocket } from "./websocket.js";
import { logger } from "./utils/logger.js";
import { closeRedis, getRedisClient } from "./utils/cache.js";
import { transcodeQueue } from "./transcodeQueue.js";
import { startVideoAiQueue, stopVideoAiQueue } from "./videoAiQueue.js";

const PORT = process.env.PORT || 5001;
const server = http.createServer(app);

// Setup WebSocket
const io = setupWebSocket(server);
transcodeQueue.start();
startVideoAiQueue();

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  try {
    await Promise.all([transcodeQueue.stop(), stopVideoAiQueue(), io.close()]);
    await closeRedis();
  } catch (error) {
    logger.error("Shutdown failed", { error: error.message });
    process.exitCode = 1;
  }
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

server.listen(PORT, async () => {
  const redisClient = await getRedisClient().catch(() => null);
  const redisStatus = redisClient && redisClient.isOpen ? "Connected" : "Offline (In-Memory Fallback Active)";

  console.log(`========================================`);
  console.log(`🚀 HarStream Local Backend Running!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🔌 WebSocket Server: Enabled`);
  console.log(`📊 Logging: Winston Ready`);
  console.log(`💾 Redis Status: ${redisStatus}`);
  console.log(`========================================`);

  logger.info("Server Started", {
    port: PORT,
    environment: process.env.NODE_ENV || "development",
    redisStatus,
  });
});
