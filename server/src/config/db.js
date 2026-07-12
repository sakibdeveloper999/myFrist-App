const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studyhelper');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.warn(`[Warning] MongoDB Connection failed: ${error.message}. Continuing in offline-db mode...`);
  }
};

module.exports = connectDB;
