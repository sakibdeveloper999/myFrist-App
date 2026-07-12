const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User.model');

// Helper: Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'f3fdf866453f65e23f9bf285f269a8489cfd3c12140a334ea4390b1bf5e6a2ef', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// Register User
exports.register = async (req, res) => {
  try {
    const { name, email, password, className } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide name, email and password' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Hash Password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create User
    const user = await User.create({
      name,
      email,
      passwordHash,
      class: className || 'Other',
      subjects: className === 'SSC' || className === 'HSC' ? ['Mathematics', 'Physics', 'Chemistry', 'English'] : ['General Science', 'English']
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        class: user.class,
        subjects: user.subjects,
        streak: user.streak,
        studyGoalHours: user.studyGoalHours,
        preferredLang: user.preferredLang
      }
    });
  } catch (error) {
    console.error('[Register] Error:', error.message);
    res.status(500).json({ message: 'Server registration error' });
  }
};

// Login User
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    res.json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        class: user.class,
        subjects: user.subjects,
        streak: user.streak,
        studyGoalHours: user.studyGoalHours,
        preferredLang: user.preferredLang
      }
    });
  } catch (error) {
    console.error('[Login] Error:', error.message);
    res.status(500).json({ message: 'Server login error' });
  }
};

// Get current profile
exports.getMe = async (req, res) => {
  try {
    res.json(req.user);
  } catch (error) {
    res.status(500).json({ message: 'Server profile fetch error' });
  }
};

// Update profile settings
exports.updateProfile = async (req, res) => {
  try {
    const { name, className, subjects, studyGoalHours, preferredLang } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name) user.name = name;
    if (className) user.class = className;
    if (subjects) user.subjects = subjects;
    if (studyGoalHours !== undefined) user.studyGoalHours = studyGoalHours;
    if (preferredLang) user.preferredLang = preferredLang;

    await user.save();

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      class: user.class,
      subjects: user.subjects,
      streak: user.streak,
      studyGoalHours: user.studyGoalHours,
      preferredLang: user.preferredLang
    });
  } catch (error) {
    console.error('[UpdateProfile] Error:', error.message);
    res.status(500).json({ message: 'Server profile update error' });
  }
};
