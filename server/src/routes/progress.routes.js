const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progress.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.post('/session', progressController.logSession);
router.post('/quiz', progressController.saveQuizResult);
router.get('/stats', progressController.getStats);
router.get('/weak-topics', progressController.getWeakTopics);

module.exports = router;
