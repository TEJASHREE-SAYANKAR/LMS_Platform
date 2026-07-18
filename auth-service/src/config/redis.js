const Redis = require("ioredis");

// Single shared Redis connection used for:
// 1. Rate limiting (login brute-force protection)
// 2. Storing/validating refresh tokens (with TTL matching token expiry)
const redisClient = new Redis(process.env.REDIS_URL, {
  maxRetriesPerRequest: 3,
});

redisClient.on("connect", () => {
  console.log("[auth-service] Redis connected");
});

redisClient.on("error", (err) => {
  console.error("[auth-service] Redis error:", err.message);
});

module.exports = redisClient;
