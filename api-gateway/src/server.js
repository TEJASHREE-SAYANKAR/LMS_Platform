require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { createProxyMiddleware } = require("http-proxy-middleware");

const app = express();
app.use(cors());

// global first line of defense — per-IP, in front of everything
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

app.get("/health", (req, res) =>
  res.json({ status: "ok", service: "api-gateway" }),
);

// Route everything under /api/auth/* straight to Auth Service
app.use(
  "/api/auth",
  createProxyMiddleware({
    target: process.env.AUTH_SERVICE_URL,
    changeOrigin: true,
  }),
);

// Route everything under /api/courses/* straight to Course Service
app.use(
  "/api/courses",
  createProxyMiddleware({
    target: process.env.COURSE_SERVICE_URL,
    changeOrigin: true,
  }),
);

const PORT = process.env.PORT;
app.listen(PORT, () => console.log(`[api-gateway] running on port ${PORT}`));
