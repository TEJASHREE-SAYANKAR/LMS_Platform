## Folder Structure
lms-platform/
├── docker-compose.yml
├── api-gateway/
│   ├── src/
│   │   ├── routes/
│   │   ├── middleware/ (auth verify, rate-limit)
│   │   └── server.js
│   └── package.json
├── auth-service/
│   ├── src/
│   │   ├── models/ (User.js)
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/ (rateLimiter.js)
│   │   ├── config/ (redis.js, db.js)
│   │   └── server.js
│   └── package.json
├── course-service/
│   ├── src/
│   │   ├── models/ (Course.js, Enrollment.js)
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── cache/ (redisCache.js)
│   │   └── server.js
│   └── package.json
├── notification-service/
│   ├── src/
│   │   ├── queues/ (BullMQ worker)
│   │   ├── templates/
│   │   └── server.js
│   └── package.json
└── client/ (React app)

