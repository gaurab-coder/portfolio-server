// controllers/verifyOtp.controller.js

const catchAsync = require('../utils/catchAsync');
const VerifyOtpService = require('../services/verifyOtp.service');

exports.verifyOtp = catchAsync(async (req, res) => {
  const { email, otp } = req.body;

  await VerifyOtpService.verifyUserOtp(email, otp);

  res.status(200).json({
    msg: 'Email verified successfully',
  });
});