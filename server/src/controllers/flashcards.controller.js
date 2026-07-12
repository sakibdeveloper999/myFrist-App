const Flashcard = require('../models/Flashcard.model');
const { calculateSM2 } = require('../services/sm2.service');

// Get all due flashcards
exports.getDueCards = async (req, res) => {
  try {
    const today = new Date();
    // Include all cards scheduled up to today's end
    today.setHours(23, 59, 59, 999);

    const dueCards = await Flashcard.find({
      userId: req.user._id,
      nextReviewAt: { $lte: today }
    }).sort({ nextReviewAt: 1 });

    res.json(dueCards);
  } catch (error) {
    console.error('[Flashcards.getDueCards] Error:', error.message);
    res.status(500).json({ message: 'Fetching due flashcards failed' });
  }
};

// Create bulk/single flashcards
exports.createCards = async (req, res) => {
  try {
    const { subject, topic, cards } = req.body; // cards: [{front, back}]
    if (!subject || !cards || !Array.isArray(cards)) {
      return res.status(400).json({ message: 'Subject and cards array are required' });
    }

    const created = [];
    for (const card of cards) {
      if (card.front && card.back) {
        const doc = await Flashcard.create({
          userId: req.user._id,
          subject,
          topic: topic || 'General',
          front: card.front,
          back: card.back,
          nextReviewAt: new Date() // ready immediately
        });
        created.push(doc);
      }
    }

    res.status(201).json(created);
  } catch (error) {
    console.error('[Flashcards.createCards] Error:', error.message);
    res.status(500).json({ message: 'Creating flashcards failed' });
  }
};

// Submit card review (runs SM-2 updates)
exports.reviewCard = async (req, res) => {
  try {
    const { rating } = req.body; // 0 to 5
    if (rating === undefined) {
      return res.status(400).json({ message: 'Rating (0-5) is required' });
    }

    const card = await Flashcard.findOne({ _id: req.params.id, userId: req.user._id });
    if (!card) {
      return res.status(404).json({ message: 'Flashcard not found' });
    }

    // Run SM-2 Spaced Repetition calculation
    const updates = calculateSM2(
      rating,
      card.repetitions,
      card.interval,
      card.easeFactor
    );

    // Apply updates
    card.repetitions = updates.repetitions;
    card.interval = updates.interval;
    card.easeFactor = updates.easeFactor;
    card.nextReviewAt = updates.nextReviewAt;

    await card.save();
    res.json(card);
  } catch (error) {
    console.error('[Flashcards.reviewCard] Error:', error.message);
    res.status(500).json({ message: 'Submitting review failed' });
  }
};

// Get all user flashcards (for lists)
exports.getAllCards = async (req, res) => {
  try {
    const cards = await Flashcard.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(cards);
  } catch (error) {
    console.error('[Flashcards.getAllCards] Error:', error.message);
    res.status(500).json({ message: 'Fetching all flashcards failed' });
  }
};
