const express = require('express');
const router = express.Router();
const plannerController = require('../controllers/planner.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/calendar', plannerController.getCalendar);
router.post('/exam', plannerController.addExam);

module.exports = router;
