const mongoose = require('mongoose');

const StudyPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  examName: {
    type: String,
    required: true,
    trim: true
  },
  examDate: {
    type: Date,
    required: true
  },
  subjects: {
    type: [String],
    default: []
  },
  weakTopics: {
    type: [String],
    default: []
  },
  hoursPerDay: {
    type: Number,
    default: 2
  },
  plan: [{
    date: String, // 'YYYY-MM-DD'
    tasks: [{
      subject: String,
      topic: String,
      durationMin: Number,
      type: String, // 'revision' | 'practice' | 'reading'
      priority: String // 'high' | 'medium' | 'low'
    }]
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('StudyPlan', StudyPlanSchema);
