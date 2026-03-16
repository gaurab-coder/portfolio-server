// controllers/skill.controller.js
const catchAsync = require('../utils/catchAsync');
const SkillService = require('../services/skill.service');

exports.create = catchAsync(async (req, res) => {
  const skill = await SkillService.create(req.user.id, req.body);
  res.status(201).json(skill);
});

exports.update = catchAsync(async (req, res) => {
  const skill = await SkillService.update(req.params.id, req.body);
  res.json(skill);
});

exports.remove = catchAsync(async (req, res) => {
  await SkillService.remove(req.params.id);
  res.status(204).send();
});

exports.getAllPublic = catchAsync(async (req, res) => {
  const skills = await SkillService.getAllPublic();
  res.json({ skills });
});

exports.getByCategory = catchAsync(async (req, res) => {
  const skills = await SkillService.getByCategory(req.params.category);
  res.json({ skills });
});

exports.getByIdPublic = catchAsync(async (req, res) => {
  const skill = await SkillService.getById(req.params.id);
  res.json(skill);
});

exports.getAllAdmin = catchAsync(async (req, res) => {
  const skills = await SkillService.getAllAdmin();
  res.json({ skills });
});

exports.searchAdmin = catchAsync(async (req, res) => {
  const result = await SkillService.searchAdmin(req.query);
  res.json(result);
});

exports.getAdminSkillById = catchAsync(async (req, res) => {
  const skill = await SkillService.getByIdAdmin(req.params.id);
  res.json(skill);
});
