const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
  enrollment: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    index: true
  },
  email: {
    type: String,
    required: true,
    index: true
  },
  department: String,
  semester: Number,
  faceTrained: {
    type: Boolean,
    default: false,
    index: true
  },
  trainingImageCount: {
    type: Number,
    default: 0
  },
  faceEmbeddings: [Number],
  livenessScore: {
    type: Number,
    default: 0
  },
  recognitionScore: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { collection: 'students' });

StudentSchema.index({ enrollment: 1, faceTrained: 1 });
StudentSchema.index({ department: 1, semester: 1 });
StudentSchema.index({ updatedAt: -1 });

StudentSchema.query.lean = function() {
  return this.lean();
};

module.exports = mongoose.model('Student', StudentSchema, 'students');
