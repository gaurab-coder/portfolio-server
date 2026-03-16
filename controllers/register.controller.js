// controllers/register.controller.js

const catchAsync = require('../utils/catchAsync');
const RegisterService = require('../services/register.service');

exports.register = catchAsync(async (req, res) => {
  const { username, email, password, role } = req.body;

  const result = await RegisterService.registerUser({ username, email, password, role });

  res.status(201).json(result);
});

exports.registerAdmin = catchAsync(async (req, res) => {
  const { username, email, password } = req.body;

  const result = await RegisterService.registerAdmin({ username, email, password });

  res.status(201).json(result);
});