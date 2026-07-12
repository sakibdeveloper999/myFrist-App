const express = require('express');
const router = express.Router();
const scanController = require('../controllers/scan.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.post('/ocr', scanController.ocr);
router.post('/notes', scanController.saveNote);
router.get('/notes', scanController.getNotes);

module.exports = router;
