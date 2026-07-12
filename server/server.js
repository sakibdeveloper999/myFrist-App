require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./src/config/db');
const { apiLimiter } = require('./src/middleware/rateLimit.middleware');

// Route imports
const authRoutes = require('./src/routes/auth.routes');
const aiRoutes = require('./src/routes/ai.routes');
const tasksRoutes = require('./src/routes/tasks.routes');
const plannerRoutes = require('./src/routes/planner.routes');
const scanRoutes = require('./src/routes/scan.routes');
const flashcardsRoutes = require('./src/routes/flashcards.routes');
const progressRoutes = require('./src/routes/progress.routes');

// Connect to Database
connectDB();

const app = express();

// Security Middlewares
app.use(helmet());
app.use(cors({
  origin: '*' // Allow all origins for local mobile testing convenience
}));

// Body Parsers (Increased limit to support base64 scanning uploads)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Apply rate limiting to all requests
app.use('/api', apiLimiter);

// Bind routes
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/planner', plannerRoutes);
app.use('/api/scan', scanRoutes);
app.use('/api/flashcards', flashcardsRoutes);
app.use('/api/progress', progressRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'StudyHelper API is healthy and running' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[GlobalError] Unhandled error:', err.stack);
  res.status(500).json({ message: 'Something went wrong on the server!' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
