const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  class: {
    type: String,
    enum: ['SSC', 'HSC', 'Other'],
    default: 'Other'
  },
  studyGoalHours: {
    type: Number,
    default: 2
  },
  subjects: {
    type: [String],
    default: []
  },
  streak: {
    type: Number,
    default: 0
  },
  lastStudiedAt: {
    type: Date
  },
  preferredLang: {
    type: String,
    enum: ['en', 'bn'],
    default: 'en'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', UserSchema);
