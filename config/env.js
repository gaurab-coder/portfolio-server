/**
 * @desc Validates that all required environment variables are defined
 * @usage Called during server initialization before other modules load
 * @throws Error if any critical environment variable is missing
 */

const validateEnv = () => {
  // List of required environment variables for application runtime
  const requiredEnv = [
    // Database & Security
    'MONGO_URI',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',

    // Email Service
    'EMAIL_SERVICE',
    'EMAIL_USER',
    'EMAIL_PASS',
    'EMAIL_FROM',

    // Cloudinary (Media Storage)
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
    'CLOUDINARY_CLOUD_NAME',

    // Google OAuth
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',

    // Application URLs
    'FRONTEND_URL',
    'API_BASE_URL',
    'BACKEND_URL',
  ];

  // Find any variables that are missing from process.env
  const missing = requiredEnv.filter((env) => !process.env[env]);

  if (missing.length) {
    // Throw an error listing all missing variables to prevent silent failures
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
};

module.exports = { validateEnv };
