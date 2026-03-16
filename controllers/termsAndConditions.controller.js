// controllers/termsAndConditions.controller.js

const catchAsync = require('../utils/catchAsync');
const TermsAndConditionsService = require('../services/termsAndConditions.service');

exports.getPublicTerms = catchAsync(async (req, res) => {
  const terms = await TermsAndConditionsService.getPublic();
  res.json(terms);
});

exports.getAdminTerms = catchAsync(async (req, res) => {
  const terms = await TermsAndConditionsService.getForAdmin();
  res.json(terms);
});

exports.updateTerms = catchAsync(async (req, res) => {
  const result = await TermsAndConditionsService.update(req);
  res.json({
    message: 'Terms and Conditions saved successfully',
    termsAndConditions: result,
  });
});