const redisClient = require("../../../auth-service/src/config/redis");

const CACHE_KEY_ALL_COURSES = "cache:courses:all";
const TTL = parseInt(process.env.CACHE_TTL_SECONDS, 10) || 300;

const getCachedCourses = async () => {
  const cached = await redisClient.get(CACHE_KEY_ALL_COURSES);
  return cached ? JSON.parse(cached) : null;
};

const setCachedCourses = async (courses) => {
  await redisClient.set(
    CACHE_KEY_ALL_COURSES,
    JSON.stringify(courses),
    "EX",
    TTL,
  );
};

// Called whenever a course is created/updated/deleted — cache would otherwise
// serve stale data for up to TTL seconds after a write
const invalidateCourseCache = async () => {
  await redisClient.del(CACHE_KEY_ALL_COURSES);
};

module.exports = { getCachedCourses, setCachedCourses, invalidateCourseCache };
