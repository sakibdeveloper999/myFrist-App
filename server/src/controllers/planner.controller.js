const StudyPlan = require('../models/StudyPlan.model');

// Get calendar events (Exams + AI study plan dates)
exports.getCalendar = async (req, res) => {
  try {
    const plans = await StudyPlan.find({ userId: req.user._id }).sort({ examDate: 1 });
    
    // Format response to combine exams list and calendar tasks list
    const calendarEvents = {
      exams: plans.map(p => ({
        id: p._id,
        title: p.examName,
        date: p.examDate.toISOString().split('T')[0]
      })),
      studyTasks: plans.reduce((acc, p) => {
        p.plan.forEach(day => {
          if (!acc[day.date]) acc[day.date] = [];
          day.tasks.forEach(t => {
            acc[day.date].push({
              subject: t.subject,
              topic: t.topic,
              durationMin: t.durationMin,
              type: t.type,
              priority: t.priority
            });
          });
        });
        return acc;
      }, {})
    };

    res.json(calendarEvents);
  } catch (error) {
    console.error('[Planner.getCalendar] Error:', error.message);
    res.status(500).json({ message: 'Fetching calendar events failed' });
  }
};

// Add / Update Exam Event
exports.addExam = async (req, res) => {
  try {
    const { examName, examDate, subjects, hoursPerDay } = req.body;
    if (!examName || !examDate) {
      return res.status(400).json({ message: 'Exam Name and Exam Date are required' });
    }

    // Check if a plan already exists for this exam name
    let plan = await StudyPlan.findOne({ userId: req.user._id, examName });

    if (plan) {
      plan.examDate = new Date(examDate);
      if (subjects) plan.subjects = subjects;
      if (hoursPerDay) plan.hoursPerDay = hoursPerDay;
      await plan.save();
    } else {
      plan = await StudyPlan.create({
        userId: req.user._id,
        examName,
        examDate: new Date(examDate),
        subjects: subjects || req.user.subjects,
        hoursPerDay: hoursPerDay || req.user.studyGoalHours || 2,
        plan: [] // empty AI plan to start, can be generated later via AI call
      });
    }

    res.status(201).json(plan);
  } catch (error) {
    console.error('[Planner.addExam] Error:', error.message);
    res.status(500).json({ message: 'Adding exam date failed' });
  }
};
