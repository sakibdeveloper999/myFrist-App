const mongoose = require('mongoose');

const StudySessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: String,
    trim: true
  },
  type: {
    type: String,
    enum: ['pomodoro', 'free', 'exam-mode'],
    default: 'free'
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date
  },
  durationMin: {
    type: Number,
    default: 0
  },
  pomodoroCount: {
    type: Number,
    default: 0
  },
  date: {
    type: String, // 'YYYY-MM-DD'
    required: true
  }
});

module.exports = mongoose.model('StudySession', StudySessionSchema);
