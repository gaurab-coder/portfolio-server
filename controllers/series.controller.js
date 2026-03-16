// controllers/series.controller.js
const catchAsync = require('../utils/catchAsync');
const SeriesService = require('../services/series.service');

exports.createSeries = catchAsync(async (req, res) => {
  const series = await SeriesService.create(req);
  res.status(201).json({
    message: 'Series created successfully',
    series,
  });
});

exports.updateSeries = catchAsync(async (req, res) => {
  const series = await SeriesService.update(req.params.id, req);
  res.json({
    message: 'Series updated successfully',
    series,
  });
});

exports.getPublishedSeries = catchAsync(async (req, res) => {
  const result = await SeriesService.getPublishedList(req.query);
  res.json(result);
});

exports.getSeriesBySlug = catchAsync(async (req, res) => {
  const series = await SeriesService.getBySlug(req.params.slug);
  res.json(series);
});

exports.getAllSeriesAdmin = catchAsync(async (req, res) => {
  const result = await SeriesService.getAllAdmin(req.query);
  res.json(result);
});

exports.getSeriesAdminById = catchAsync(async (req, res) => {
  const series = await SeriesService.getAdminById(req.params.id);
  res.json(series);
});

exports.deleteSeries = catchAsync(async (req, res) => {
  await SeriesService.delete(req.params.id);
  res.status(204).send();
});