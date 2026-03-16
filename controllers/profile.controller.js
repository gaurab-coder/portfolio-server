// controllers/profile.controller.js

const catchAsync = require('../utils/catchAsync');
const ProfileService = require('../services/profile.service');

exports.createOrUpdateProfile = catchAsync(async (req, res) => {
  const profile = await ProfileService.createOrUpdate(req);
  res.json(profile);
});

exports.getOwnProfile = catchAsync(async (req, res) => {
  const profile = await ProfileService.getOwn(req.user.id);
  res.json(profile);
});

exports.updateProfile = catchAsync(async (req, res) => {
  const profile = await ProfileService.updatePartial(req);
  res.json(profile);
});

exports.removeProfilePicture = catchAsync(async (req, res) => {
  const result = await ProfileService.removePicture(req.user.id);
  res.json(result);
});

exports.getProfileByUsername = catchAsync(async (req, res) => {
  const profile = await ProfileService.getPublicByUsername(req.params.username);
  res.json(profile);
});

exports.getProfileById = catchAsync(async (req, res) => {
  const profile = await ProfileService.getPublicById(req.params.userId);
  res.json(profile);
});

exports.deleteProfile = catchAsync(async (req, res) => {
  const result = await ProfileService.deleteProfile(req.user.id);
  res.json(result);
});


/**
 * GET /api/profiles/me
 */
exports.getMe = catchAsync(async (req, res) => {
  const user = await ProfileService.getMe(req.user.id);
  res.json(user);
});

/**
 * PUT /api/profiles/me
 */
exports.updateMe = catchAsync(async (req, res) => {
  const { username, email } = req.body;
  const result = await ProfileService.updateMe(req.user.id, { username, email });
  res.json(result);
});