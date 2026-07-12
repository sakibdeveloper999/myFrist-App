const Task = require('../models/Task.model');
const User = require('../models/User.model');

// Get all tasks for user
exports.getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.user._id }).sort({ dueDate: 1 });
    res.json(tasks);
  } catch (error) {
    console.error('[GetTasks] Error:', error.message);
    res.status(500).json({ message: 'Server tasks fetch error' });
  }
};

// Create Task
exports.createTask = async (req, res) => {
  try {
    const { title, subject, dueDate, priority, type } = req.body;
    if (!title) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    const task = await Task.create({
      userId: req.user._id,
      title,
      subject,
      dueDate: dueDate || new Date(),
      priority: priority || 'medium',
      type: type || 'revision'
    });

    res.status(201).json(task);
  } catch (error) {
    console.error('[CreateTask] Error:', error.message);
    res.status(500).json({ message: 'Server task creation error' });
  }
};

// Update Task (Toggle complete)
exports.updateTask = async (req, res) => {
  try {
    const { title, subject, dueDate, isCompleted, priority, type } = req.body;
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (title) task.title = title;
    if (subject) task.subject = subject;
    if (dueDate) task.dueDate = dueDate;
    if (priority) task.priority = priority;
    if (type) task.type = type;

    if (isCompleted !== undefined) {
      task.isCompleted = isCompleted;
      if (isCompleted) {
        task.completedAt = new Date();
        
        // Update user study streak when completing a task
        const user = await User.findById(req.user._id);
        if (user) {
          const today = new Date();
          today.setHours(0,0,0,0);
          
          let updateStreak = false;
          if (!user.lastStudiedAt) {
            user.streak = 1;
            updateStreak = true;
          } else {
            const lastStudyDate = new Date(user.lastStudiedAt);
            lastStudyDate.setHours(0,0,0,0);
            
            const diffTime = Math.abs(today - lastStudyDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays === 1) {
              // Studied yesterday, increment streak
              user.streak += 1;
              updateStreak = true;
            } else if (diffDays > 1) {
              // Streak broken
              user.streak = 1;
              updateStreak = true;
            }
          }
          
          if (updateStreak) {
            user.lastStudiedAt = new Date();
            await user.save();
          }
        }
      } else {
        task.completedAt = null;
      }
    }

    await task.save();
    res.json(task);
  } catch (error) {
    console.error('[UpdateTask] Error:', error.message);
    res.status(500).json({ message: 'Server task update error' });
  }
};

// Delete Task
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('[DeleteTask] Error:', error.message);
    res.status(500).json({ message: 'Server task deletion error' });
  }
};
