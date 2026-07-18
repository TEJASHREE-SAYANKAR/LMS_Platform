const { Queue } = require("bullmq");
const redisClient = require("../config/redis");
const notificationQueue = new Queue("notifications", {
  connection: redisClient,
});

module.exports = notificationQueue;
