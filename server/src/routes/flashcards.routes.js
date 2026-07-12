const express = require('express');
const router = express.Router();
const flashcardsController = require('../controllers/flashcards.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/due', flashcardsController.getDueCards);
router.get('/', flashcardsController.getAllCards);
router.post('/', flashcardsController.createCards);
router.post('/review/:id', flashcardsController.reviewCard);

module.exports = router;
