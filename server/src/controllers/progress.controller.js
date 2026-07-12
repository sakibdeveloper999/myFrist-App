const StudySession = require('../models/StudySession.model');
const QuizResult = require('../models/QuizResult.model');
const User = require('../models/User.model');

// Log study session (Start/End)
exports.logSession = async (req, res) => {
  try {
    const { subject, type, startTime, endTime, durationMin, pomodoroCount } = req.body;
    
    const todayStr = new Date().toISOString().split('T')[0];

    const session = await StudySession.create({
      userId: req.user._id,
      subject,
      type: type || 'free',
      startTime: startTime || new Date(),
      endTime: endTime || new Date(),
      durationMin: durationMin || 0,
      pomodoroCount: pomodoroCount || 0,
      date: todayStr
    });

    // Update study streak on user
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
          user.streak += 1;
          updateStreak = true;
        } else if (diffDays > 1) {
          user.streak = 1;
          updateStreak = true;
        }
      }
      
      if (updateStreak) {
        user.lastStudiedAt = new Date();
        await user.save();
      }
    }

    res.status(201).json(session);
  } catch (error) {
    console.error('[Progress.logSession] Error:', error.message);
    res.status(500).json({ message: 'Logging study session failed' });
  }
};

// Get stats dashboard report
exports.getStats = async (req, res) => {
  try {
    const userId = req.user._id;

    // 1. Calculate total hours studied
    const sessions = await StudySession.find({ userId });
    const totalMinutes = sessions.reduce((sum, s) => sum + (s.durationMin || 0), 0);
    const totalHours = parseFloat((totalMinutes / 60).toFixed(1));

    // 2. Average Quiz Accuracy
    const quizzes = await QuizResult.find({ userId });
    const totalQuizzes = quizzes.length;
    const avgAccuracy = totalQuizzes > 0
      ? Math.round(quizzes.reduce((sum, q) => sum + (q.score || 0), 0) / totalQuizzes)
      : 0;

    // 3. Spaced Repetition Flashcards count
    const User = require('../models/User.model');
    const user = await User.findById(userId);

    // 4. Weekly Bar Chart Data (Last 7 Days)
    const weeklyData = [];
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = daysOfWeek[d.getDay()];

      // Find sessions on this day
      const daySessions = sessions.filter(s => s.date === dateStr);
      const dayMinutes = daySessions.reduce((sum, s) => sum + (s.durationMin || 0), 0);

      weeklyData.push({
        day: dayName,
        minutes: dayMinutes,
        hours: parseFloat((dayMinutes / 60).toFixed(1))
      });
    }

    res.json({
      streak: user ? user.streak : 0,
      totalHours,
      avgAccuracy,
      totalQuizzes,
      weeklyData
    });
  } catch (error) {
    console.error('[Progress.getStats] Error:', error.message);
    res.status(500).json({ message: 'Fetching stats report failed' });
  }
};

// Get Weak Topics Analysis
exports.getWeakTopics = async (req, res) => {
  try {
    const quizzes = await QuizResult.find({ userId: req.user._id });
    
    // Group quiz accuracy by topic
    const topicStats = {};
    quizzes.forEach(q => {
      if (!topicStats[q.topic]) {
        topicStats[q.topic] = {
          topic: q.topic,
          subject: q.subject,
          totalScore: 0,
          count: 0
        };
      }
      topicStats[q.topic].totalScore += q.score;
      topicStats[q.topic].count += 1;
    });

    const analyzed = Object.values(topicStats).map(t => ({
      topic: t.topic,
      subject: t.subject,
      avgScore: Math.round(t.totalScore / t.count),
      quizzesTaken: t.count
    }));

    // Sort by lowest score (weakest topic first)
    analyzed.sort((a, b) => a.avgScore - b.avgScore);

    res.json(analyzed);
  } catch (error) {
    console.error('[Progress.getWeakTopics] Error:', error.message);
    res.status(500).json({ message: 'Analyzing weak topics failed' });
  }
};

// Submit / Save Quiz Result
exports.saveQuizResult = async (req, res) => {
  try {
    const { subject, topic, questions, score, totalQuestions, timeTakenSec } = req.body;
    if (!subject || !topic || score === undefined || !totalQuestions) {
      return res.status(400).json({ message: 'Subject, topic, score, and total questions are required' });
    }

    const quiz = await QuizResult.create({
      userId: req.user._id,
      subject,
      topic,
      questions,
      score,
      totalQuestions,
      timeTakenSec: timeTakenSec || 0
    });

    res.status(201).json(quiz);
  } catch (error) {
    console.error('[Progress.saveQuizResult] Error:', error.message);
    res.status(500).json({ message: 'Saving quiz result failed' });
  }
};
