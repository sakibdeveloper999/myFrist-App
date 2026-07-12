const { claudeVisionOcr } = require('../services/claude.service');
const Note = require('../models/Note.model');

// OCR Scan Image
exports.ocr = async (req, res) => {
  try {
    const { imageBase64, mediaType } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ message: 'Image base64 data is required' });
    }

    const type = mediaType || 'image/jpeg';
    const extractedText = await claudeVisionOcr(imageBase64, type);
    
    res.json({ text: extractedText });
  } catch (error) {
    console.error('[ScanController.ocr] Error:', error.message);
    res.status(500).json({ message: 'OCR scanning failed' });
  }
};

// Save Extracted Note
exports.saveNote = async (req, res) => {
  try {
    const { title, content, summary, subject, imageUrl, source } = req.body;
    if (!content) {
      return res.status(400).json({ message: 'Content is required to save note' });
    }

    const note = await Note.create({
      userId: req.user._id,
      title: title || 'Scanned Note',
      content,
      summary,
      subject,
      imageUrl,
      source: source || 'scan'
    });

    res.status(201).json(note);
  } catch (error) {
    console.error('[ScanController.saveNote] Error:', error.message);
    res.status(500).json({ message: 'Saving note failed' });
  }
};

// Get all notes for user
exports.getNotes = async (req, res) => {
  try {
    const notes = await Note.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    console.error('[ScanController.getNotes] Error:', error.message);
    res.status(500).json({ message: 'Fetching notes failed' });
  }
};
