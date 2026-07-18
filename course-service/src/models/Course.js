const mongoose = require("mongoose");

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    contentUrl: { type: String }, // video/doc link
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    instructorId: { type: String, required: true }, // userId from Auth Service (no local FK)
    price: { type: Number, default: 0 },
    lessons: [lessonSchema],
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Course", courseSchema);
