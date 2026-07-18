require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("../../auth-service/src/config/db");
const courseRoutes = require("./routes/courseRoutes");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) =>
  res.json({ status: "ok", service: "course-service" }),
);
app.use("/api/courses", courseRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
});

const PORT = process.env.PORT;
connectDB().then(() => {
  app.listen(PORT, () =>
    console.log(`[course-service] running on port ${PORT}`),
  );
});
