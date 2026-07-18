const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../../../auth-service/src/middleware/authenticate");
const {
  getAllCourses,
  createCourse,
  enrollInCourse,
  getMyCourses,
  updateProgress,
} = require("../controllers/courseController");

router.get("/", getAllCourses); // public catalog, cached
router.post("/", authenticate, authorize("instructor", "admin"), createCourse);
router.post(
  "/enroll/:courseId",
  authenticate,
  authorize("student"),
  enrollInCourse,
);
router.get("/my-courses", authenticate, authorize("student"), getMyCourses);
router.patch(
  "/progress/:courseId",
  authenticate,
  authorize("student"),
  updateProgress,
);

module.exports = router;
