const rateLimit = require("express-rate-limit");
const RedisStore = require("rate-limit-redis").default;
const redisClient = require("../config/redis");

// Why Redis-backed instead of default in-memory store:
// In-memory rate limiting only works per-instance. The moment this service
// is scaled horizontally (2+ instances behind a load balancer), an attacker
// can just get routed to a fresh instance and reset their attempt count.
// Redis gives every instance a shared view of attempt counts.

const loginRateLimiter = rateLimit({
  windowMs:
    (parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MIN, 10) || 15) * 60 * 1000,
  max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX, 10) || 5,
  standardHeaders: true, // return rate limit info in RateLimit-* headers
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after some time.",
  },
  // Key by email (if provided) + IP, so one bad actor can't lock out
  // everyone sharing an IP, but also can't hammer a single account from
  // different IPs
  keyGenerator: (req) => {
    const email = req.body?.email ? req.body.email.toLowerCase() : "unknown";
    return `${req.ip}:${email}`;
  },
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
    prefix: "rl:login:",
  }),
});

// A looser, general-purpose limiter for registration / other public endpoints
const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
    prefix: "rl:general:",
  }),
});

module.exports = { loginRateLimiter, generalRateLimiter };
