// services/verifyOtp.service.js

const User = require('../models/User');

exports.verifyUserOtp = async (email, otp) => {
  const user = await User.findOne({ email });

  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  if (user.isVerified) {
    const err = new Error('User already verified');
    err.statusCode = 400;
    throw err;
  }

  if (user.otp !== otp) {
    const err = new Error('Invalid OTP');
    err.statusCode = 400;
    throw err;
  }

  if (user.otpExpiry < Date.now()) {
    const err = new Error('OTP has expired');
    err.statusCode = 400;
    throw err;
  }

 
  user.isVerified = true;
  user.otp = null;
  user.otpExpiry = null;
  await user.save();

  
 

  console.log(`User verified via OTP: ${user.email}`);
};