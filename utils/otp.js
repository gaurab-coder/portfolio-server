/**
 * @desc Utility to generate a 6-digit One-Time Password (OTP)
 * @usage Can be used for email/password login, verification flows, or 2FA
 * @returns {string} 6-digit numeric OTP as a string
 */

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

module.exports = { generateOTP };
