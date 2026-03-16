const catchAsync = require('../utils/catchAsync');
const AboutMeService = require('../services/aboutMe.service');

exports.getPublicAboutMe = catchAsync(async (req, res) => {
  const about = await AboutMeService.getPublic();
  res.json(about);
});

exports.getAdminAboutMe = catchAsync(async (req, res) => {
  const about = await AboutMeService.getForAdmin();
  res.json(about);
});

exports.updateAboutMe = catchAsync(async (req, res) => {
  const result = await AboutMeService.update(req);
  res.json({
    message: 'About Me page saved successfully',
    about: result,
  });
});