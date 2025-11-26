const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  content: String,
  completed: { type: Boolean, default: false }
});

module.exports = mongoose.model('Course', CourseSchema);
