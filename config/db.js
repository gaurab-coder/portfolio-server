const mongoose = require('mongoose');

/**
 * @desc Establishes a connection to MongoDB using Mongoose
 * @usage Called once during server startup to initialize database connection
 * @throws Exits process if connection fails
 */
const dbConnect = async () => {
  try {
    // Connect to MongoDB using the URI from environment variables
    await mongoose.connect(process.env.MONGO_URI, {});
    console.log('MongoDB connected');
  } catch (err) {
    // Log connection error and stop the server if unable to connect
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};

module.exports = dbConnect;
