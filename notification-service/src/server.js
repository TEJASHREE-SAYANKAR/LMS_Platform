require("dotenv").config();
const express = require("express");
require("./queues/notificationQueue");

const app = express();
app.get("/health", (req, res) =>
  res.json({ status: "ok", service: "notification-service" }),
);

const PORT = process.env.PORT;
app.listen(PORT, () =>
  console.log(`[notification-service] running on port ${PORT}`),
);
