const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const {
  getCachedCourses,
  setCachedCourses,
  invalidateCourseCache,
} = require("../cache/courseCache");

// GET /courses  — cached
const getAllCourses = async (req, res) => {
  try {
    const cached = await getCachedCourses();
    if (cached) {
      return res
        .status(200)
        .json({ success: true, source: "cache", courses: cached });
    }

    const courses = await Course.find({ isPublished: true }).sort({
      createdAt: -1,
    });
    await setCachedCourses(courses);

    return res.status(200).json({ success: true, source: "db", courses });
  } catch (err) {
    console.error("[getAllCourses]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error fetching courses" });
  }
};

// POST /courses — instructor only
const createCourse = async (req, res) => {
  try {
    const { title, description, price, lessons } = req.body;

    if (!title || !description) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Title and description are required",
        });
    }

    const course = await Course.create({
      title,
      description,
      price: price || 0,
      lessons: lessons || [],
      instructorId: req.user.userId, // from JWT, set by authenticate middleware
      isPublished: true,
    });

    await invalidateCourseCache(); // stale cache would hide this new course otherwise

    return res.status(201).json({ success: true, course });
  } catch (err) {
    console.error("[createCourse]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error creating course" });
  }
};

// POST /enroll/:courseId — student only
const enrollInCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    const enrollment = await Enrollment.create({
      studentId: req.user.userId,
      courseId,
    });

    const notificationQueue = require("../queues/notificationQueue");
    await notificationQueue.add("enrollment-confirmation", {
      studentId: req.user.userId,
      courseId,
    });

    return res.status(201).json({ success: true, enrollment });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ success: false, message: "Already enrolled in this course" });
    }
    console.error("[enrollInCourse]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error during enrollment" });
  }
};

// GET /my-courses — student's enrolled courses
const getMyCourses = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({
      studentId: req.user.userId,
    }).populate("courseId");
    return res.status(200).json({ success: true, enrollments });
  } catch (err) {
    console.error("[getMyCourses]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error fetching enrollments" });
  }
};

// PATCH /progress/:courseId
const updateProgress = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { progress } = req.body;

    if (progress === undefined || progress < 0 || progress > 100) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Progress must be between 0 and 100",
        });
    }

    const enrollment = await Enrollment.findOneAndUpdate(
      { studentId: req.user.userId, courseId },
      { progress },
      { new: true },
    );

    if (!enrollment) {
      return res
        .status(404)
        .json({ success: false, message: "Enrollment not found" });
    }

    return res.status(200).json({ success: true, enrollment });
  } catch (err) {
    console.error("[updateProgress]", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error updating progress" });
  }
};

module.exports = {
  getAllCourses,
  createCourse,
  enrollInCourse,
  getMyCourses,
  updateProgress,
};
