const express = require("express");
const router = express.Router();
const {
  register,
  login,
  refreshToken,
  logout,
} = require("../controllers/authController");
const {
  loginRateLimiter,
  generalRateLimiter,
} = require("../middleware/rateLimiter");

router.post("/register", generalRateLimiter, register);
router.post("/login", loginRateLimiter, login); // brute-force protection
router.post("/refresh-token", refreshToken);
router.post("/logout", logout);

module.exports = router;
