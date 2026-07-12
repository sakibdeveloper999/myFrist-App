const express = require('express');
const router = express.Router();
const tasksController = require('../controllers/tasks.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.route('/')
  .get(tasksController.getTasks)
  .post(tasksController.createTask);

router.route('/:id')
  .put(tasksController.updateTask)
  .delete(tasksController.deleteTask);

module.exports = router;
