const { Worker } = require("bullmq");
const connection = require("../config/redis");

const worker = new Worker(
  "notifications",
  async (job) => {
    // In a real app this would call an email provider (SendGrid/Nodemailer/etc).
    // For the portfolio version, we log it — the architecture is the point,
    // not the email provider integration.
    switch (job.name) {
      case "welcome-email":
        console.log(
          `[notification] Sending welcome email to ${job.data.email}`,
        );
        break;
      case "enrollment-confirmation":
        console.log(
          `[notification] Sending enrollment confirmation to student ${job.data.studentId} for course ${job.data.courseId}`,
        );
        break;
      default:
        console.log(`[notification] Unknown job type: ${job.name}`);
    }
    // simulate a bit of processing time
    await new Promise((resolve) => setTimeout(resolve, 500));
  },
  { connection },
);

worker.on("completed", (job) => {
  console.log(`[notification] Job ${job.id} (${job.name}) completed`);
});

worker.on("failed", (job, err) => {
  console.error(`[notification] Job ${job?.id} failed:`, err.message);
});

module.exports = worker;
