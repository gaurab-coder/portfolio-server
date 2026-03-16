// controllers/experience.controller.js
const catchAsync = require('../utils/catchAsync');
const ExperienceService = require('../services/experience.service');

exports.create = catchAsync(async (req, res) => {
  const experience = await ExperienceService.create(req.user.id, req.body);
  res.status(201).json(experience);
});

exports.update = catchAsync(async (req, res) => {
  const experience = await ExperienceService.update(req.params.id, req.body);
  res.json(experience);
});

exports.remove = catchAsync(async (req, res) => {
  await ExperienceService.remove(req.params.id);
  res.status(204).send();
});

exports.getAllPublic = catchAsync(async (req, res) => {
  const experiences = await ExperienceService.getAllPublic();
  res.json(experiences);
});

exports.getByIdPublic = catchAsync(async (req, res) => {
  const experience = await ExperienceService.getById(req.params.id);
  res.json(experience);
});

exports.getAllAdmin = catchAsync(async (req, res) => {
  const experiences = await ExperienceService.getAllAdmin();
  res.json({ experiences });
});

exports.searchAdmin = catchAsync(async (req, res) => {
  const result = await ExperienceService.searchAdmin(req.query);
  res.json(result);
});

exports.getAdminExperienceById = catchAsync(async (req, res) => {
  const experience = await ExperienceService.getByIdAdmin(req.params.id);
  res.json(experience);
});
