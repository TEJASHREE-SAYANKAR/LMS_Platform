const IORedis = require("ioredis");

const connection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null, // required by BullMQ workers
});

connection.on("connect", () =>
  console.log("[notification-service] Redis connected"),
);
connection.on("error", (err) =>
  console.error("[notification-service] Redis error:", err.message),
);

module.exports = connection;
