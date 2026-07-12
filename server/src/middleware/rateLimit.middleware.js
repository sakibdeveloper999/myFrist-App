const rateLimit = require('express-rate-limit');

// General rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many requests from this IP, please try again after 15 minutes'
  }
});

// Stricter rate limiter for expensive Claude AI endpoints
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30, // Limit each IP to 30 requests per hour for AI calls
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Hourly study limit reached for AI questions. Please study independently for an hour!'
  }
});

module.exports = { apiLimiter, aiLimiter };
