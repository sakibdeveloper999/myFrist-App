const mongoose = require('mongoose');

const NoteSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    default: 'Untitled Note',
    trim: true
  },
  content: {
    type: String,
    required: true
  },
  summary: {
    type: String
  },
  subject: {
    type: String,
    trim: true
  },
  imageUrl: {
    type: String
  },
  source: {
    type: String,
    enum: ['scan', 'typed', 'imported'],
    default: 'typed'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Note', NoteSchema);
