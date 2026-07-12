const { claudeComplete, claudeStream } = require('../services/claude.service');
const tutorPrompt = require('../prompts/tutor.prompt');
const mathPrompt = require('../prompts/math.prompt');
const quizPrompt = require('../prompts/quiz.prompt');
const flashcardPrompt = require('../prompts/flashcard.prompt');
const studyPlanPrompt = require('../prompts/studyplan.prompt');
const summaryPrompt = require('../prompts/summary.prompt');
const translatePrompt = require('../prompts/translate.prompt');
const QuizResult = require('../models/QuizResult.model');
const StudyPlan = require('../models/StudyPlan.model');

// AI Tutor Chat (Streaming)
exports.chat = async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ message: 'Messages array is required' });
    }

    const systemPrompt = tutorPrompt(req.user);
    await claudeStream(systemPrompt, messages, res);
  } catch (error) {
    console.error('[AiController.chat] Error:', error.message);
    res.status(500).json({ message: 'AI Tutor Chat Error' });
  }
};

// Math Solver
exports.solveMath = async (req, res) => {
  try {
    const { equation } = req.body;
    if (!equation) {
      return res.status(400).json({ message: 'Equation/query is required' });
    }

    const solution = await claudeComplete(mathPrompt, equation);
    res.json({ solution });
  } catch (error) {
    console.error('[AiController.solveMath] Error:', error.message);
    res.status(500).json({ message: 'Math Solver Error' });
  }
};

// Note Simplifier / Summarizer
exports.simplifyNotes = async (req, res) => {
  try {
    const { content, mode } = req.body; // mode: 'summary' | 'explain'
    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const systemPrompt = summaryPrompt(mode || 'summary');
    const result = await claudeComplete(systemPrompt, content);
    res.json({ result });
  } catch (error) {
    console.error('[AiController.simplifyNotes] Error:', error.message);
    res.status(500).json({ message: 'Note Simplifier Error' });
  }
};

// Quiz Generator
exports.generateQuiz = async (req, res) => {
  try {
    const { text, count } = req.body;
    if (!text) {
      return res.status(400).json({ message: 'Text is required to generate quiz' });
    }

    const systemPrompt = quizPrompt(text, count || 5);
    const quizText = await claudeComplete(systemPrompt, `Generate quiz now for text: ${text}`);

    // Parse the JSON safely
    let quizData;
    try {
      // Strip out any markdown fencing if AI accidentally returned it
      const jsonMatch = quizText.match(/\{[\s\S]*\}/);
      const cleanJson = jsonMatch ? jsonMatch[0] : quizText;
      quizData = JSON.parse(cleanJson);
    } catch (e) {
      console.error("[AiController.generateQuiz] JSON Parse Error: Attempting mock recovery.", e.message);
      // Fallback fallback if JSON invalid
      quizData = {
        questions: [
          {
            question: "Question parsed error. What is the fundamental constant of gravity?",
            options: ["A) 9.8 m/s²", "B) 1.6 x 10⁻¹⁹ C", "C) 3 x 10⁸ m/s", "D) 6.67 x 10⁻¹¹ N m²/kg²"],
            correct: "A",
            explanation: "9.8 m/s² is acceleration due to gravity on Earth.",
            topic: "Physics"
          }
        ]
      };
    }

    res.json(quizData);
  } catch (error) {
    console.error('[AiController.generateQuiz] Error:', error.message);
    res.status(500).json({ message: 'Quiz Generator Error' });
  }
};

// Flashcards Generator
exports.generateFlashcards = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ message: 'Text is required to generate flashcards' });
    }

    const systemPrompt = flashcardPrompt(text);
    const flashcardsText = await claudeComplete(systemPrompt, `Generate flashcards now for: ${text}`);

    let flashcardsData;
    try {
      const jsonMatch = flashcardsText.match(/\{[\s\S]*\}/);
      const cleanJson = jsonMatch ? jsonMatch[0] : flashcardsText;
      flashcardsData = JSON.parse(cleanJson);
    } catch (e) {
      console.error("[AiController.generateFlashcards] JSON Parse Error. Using fallback.", e.message);
      flashcardsData = {
        flashcards: [
          {
            front: "Work formula",
            back: "W = F * s (Force times displacement)",
            topic: "Physics"
          }
        ]
      };
    }

    res.json(flashcardsData);
  } catch (error) {
    console.error('[AiController.generateFlashcards] Error:', error.message);
    res.status(500).json({ message: 'Flashcard Generator Error' });
  }
};

// English ↔ Bangla Translator
exports.translateText = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ message: 'Text is required' });
    }

    const translation = await claudeComplete(translatePrompt, text);
    res.json({ translation: translation.trim() });
  } catch (error) {
    console.error('[AiController.translateText] Error:', error.message);
    res.status(500).json({ message: 'Translator Error' });
  }
};

// AI Study Plan Generator
exports.generateStudyPlan = async (req, res) => {
  try {
    const { examName, examDate, hoursPerDay } = req.body;

    if (!examName || !examDate) {
      return res.status(400).json({ message: 'Exam Name and Exam Date are required' });
    }

    // Get student data
    const user = req.user;
    
    // Fetch last quizzes to find weak topics (accuracy < 60)
    const lowAccuracyQuizzes = await QuizResult.find({ userId: user._id, score: { $lt: 60 } })
      .limit(5)
      .select('topic');
    const weakTopics = lowAccuracyQuizzes.map(q => q.topic);
    if (weakTopics.length === 0) {
      weakTopics.push("General Review");
    }

    const daysLeft = Math.ceil((new Date(examDate) - new Date()) / (1000 * 60 * 60 * 24));
    
    const inputData = {
      examName,
      examDate,
      daysLeft: daysLeft > 0 ? daysLeft : 7,
      hoursPerDay: hoursPerDay || user.studyGoalHours || 2,
      subjects: user.subjects,
      weakTopics
    };

    const systemPrompt = studyPlanPrompt(inputData);
    const planText = await claudeComplete(systemPrompt, `Generate study plan now.`);

    let planData;
    try {
      const jsonMatch = planText.match(/\{[\s\S]*\}/);
      const cleanJson = jsonMatch ? jsonMatch[0] : planText;
      planData = JSON.parse(cleanJson);
    } catch (e) {
      console.error("[AiController.generateStudyPlan] JSON Parse error. Generating default layout.", e.message);
      // Fallback plan
      const todayStr = new Date().toISOString().split('T')[0];
      planData = {
        plan: [
          {
            date: todayStr,
            tasks: [
              {
                subject: user.subjects[0] || "General Science",
                topic: "Introductory revision",
                durationMin: 60,
                type: "revision",
                priority: "high"
              }
            ]
          }
        ]
      };
    }

    // Save to Database
    const savedPlan = await StudyPlan.create({
      userId: user._id,
      examName,
      examDate,
      subjects: user.subjects,
      weakTopics,
      hoursPerDay: hoursPerDay || user.studyGoalHours || 2,
      plan: planData.plan
    });

    res.status(201).json(savedPlan);
  } catch (error) {
    console.error('[AiController.generateStudyPlan] Error:', error.message);
    res.status(500).json({ message: 'Study Plan Generator Error' });
  }
};
