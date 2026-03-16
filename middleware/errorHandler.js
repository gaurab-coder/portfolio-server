/**
 * @desc Global error handling middleware
 * @usage Catches errors from all routes and sends appropriate responses
 * @param {Error} err - Error object thrown in route or middleware
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Next middleware function
 * @returns JSON response with error message
 */

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message); // Log the error for debugging

  // Send a user-friendly message in production, detailed message in development
  res.status(err.status || 500).json({
    msg: process.env.NODE_ENV === 'production' ? 'Server Error' : err.message,
  });
};

module.exports = errorHandler;
