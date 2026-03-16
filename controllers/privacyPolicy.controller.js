// controllers/privacyPolicy.controller.js

const catchAsync = require('../utils/catchAsync');
const PrivacyPolicyService = require('../services/privacyPolicy.service');

exports.getPublicPrivacyPolicy = catchAsync(async (req, res) => {
  const policy = await PrivacyPolicyService.getPublic();
  res.json(policy);
});

exports.getAdminPrivacyPolicy = catchAsync(async (req, res) => {
  const policy = await PrivacyPolicyService.getForAdmin();
  res.json(policy);
});

exports.updatePrivacyPolicy = catchAsync(async (req, res) => {
  const result = await PrivacyPolicyService.update(req);
  res.json({
    message: 'Privacy Policy saved successfully',
    privacyPolicy: result,
  });
});