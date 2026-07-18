const User = require("../models/User");
const bcrypt = require("bcryptjs");
const redisClient = require("../config/redis");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  expiryToSeconds,
} = require("../middleware/jwt");

const REFRESH_TTL_SECONDS = expiryToSeconds(
  process.env.JWT_REFRESH_EXPIRY || "7d",
);

// POST /register
const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Name, email, and password are required",
        });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res
        .status(409)
        .json({ success: false, message: "Email already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role && ["student", "instructor"].includes(role) ? role : "student",
      // Note: "admin" role intentionally excluded here — admins should be
      // provisioned manually/via seed script, never via public registration
    });

    const notificationQueue = require("../queues/notificationQueue");
    await notificationQueue.add("welcome-email", {
      email: user.email,
      name: user.name,
    });

    return res.status(201).json({ success: true, user });
  } catch (err) {
    console.error("[register]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error during registration" });
  }
};

// POST /login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Store refresh token in Redis keyed by userId, with TTL matching its expiry.
    // This lets us invalidate a refresh token instantly on logout, and lets us
    // check "is this refresh token still valid" without decoding+trusting the JWT alone.
    await redisClient.set(
      `refresh:${user._id}`,
      refreshToken,
      "EX",
      REFRESH_TTL_SECONDS,
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: REFRESH_TTL_SECONDS * 1000,
    });

    return res.status(200).json({ success: true, accessToken, user });
  } catch (err) {
    console.error("[login]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error during login" });
  }
};

// POST /refresh-token
const refreshToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No refresh token provided" });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch (err) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid or expired refresh token" });
    }

    const storedToken = await redisClient.get(`refresh:${decoded.userId}`);
    if (!storedToken || storedToken !== token) {
      return res
        .status(401)
        .json({
          success: false,
          message: "Refresh token not recognized (possibly logged out)",
        });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const newAccessToken = generateAccessToken(user);
    return res.status(200).json({ success: true, accessToken: newAccessToken });
  } catch (err) {
    console.error("[refreshToken]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error during token refresh" });
  }
};

// POST /logout
const logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (token) {
      try {
        const decoded = verifyRefreshToken(token);
        await redisClient.del(`refresh:${decoded.userId}`);
      } catch (err) {
        // token already invalid/expired — nothing to clean up, that's fine
      }
    }
    res.clearCookie("refreshToken");
    return res
      .status(200)
      .json({ success: true, message: "Logged out successfully" });
  } catch (err) {
    console.error("[logout]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error during logout" });
  }
};

module.exports = { register, login, refreshToken, logout };
