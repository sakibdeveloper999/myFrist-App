const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { protect } = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimit.middleware');

// Protect and limit all AI endpoints
router.use(protect);
router.use(aiLimiter);

router.post('/chat', aiController.chat);
router.post('/math', aiController.solveMath);
router.post('/simplify', aiController.simplifyNotes);
router.post('/quiz', aiController.generateQuiz);
router.post('/flashcards', aiController.generateFlashcards);
router.post('/translate', aiController.translateText);
router.post('/study-plan', aiController.generateStudyPlan);

module.exports = router;
