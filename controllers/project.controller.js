// controllers/project.controller.js
const catchAsync = require('../utils/catchAsync');
const ProjectService = require('../services/project.service');

exports.createProject = catchAsync(async (req, res) => {
  const project = await ProjectService.create(req.user.id, req);
  res.status(201).json(project);
});

exports.updateProject = catchAsync(async (req, res) => {
  const project = await ProjectService.update(req.params.id, req.user.id, req);
  res.json(project);
});

exports.deleteProject = catchAsync(async (req, res) => {
  await ProjectService.delete(req.params.id, req.user.id);
  res.status(204).send();
}); 

exports.getPublishedProjects = catchAsync(async (req, res) => {
  const projects = await ProjectService.getPublished();
  res.json({ projects });
});

exports.getProjectBySlug = catchAsync(async (req, res) => {
  const project = await ProjectService.getBySlug(req.params.slug);
  res.json(project);
});

exports.getAdminProjects = catchAsync(async (req, res) => {
  const projects = await ProjectService.getAllAdmin(req.user.id);
  res.json({ projects });
});

exports.searchAdminProjects = catchAsync(async (req, res) => {
  const result = await ProjectService.searchAdmin(req.user.id, req.query);
  res.json(result);
});



exports.getAdminProjectById = catchAsync(async (req, res) => {
  const project = await ProjectService.getByIdAdmin(req.params.id, req.user.id);
  res.json(project);
});