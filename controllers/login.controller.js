// controllers/login.controller.js

const catchAsync = require('../utils/catchAsync');
const LoginService = require('../services/login.service');
const { verifyRefreshToken } = require('../utils/jwt');
const User = require('../models/User');

exports.login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const result = await LoginService.loginUser(email, password, req);

  res.status(200).json(result);
});

exports.refresh = catchAsync(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ msg: 'No refresh token provided' });
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ msg: 'Refresh token expired' });
    }
    return res.status(401).json({ msg: 'Invalid refresh token' });
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return res.status(401).json({ msg: 'User not found' });
  }

  const result = await LoginService.refreshTokens(user);

  res.status(200).json(result);
});

exports.getMe = catchAsync(async (req, res) => {
  console.log('GET /api/auth/me: Request received', { user: req.user.id });

  const userData = await LoginService.getCurrentUser(req.user.id);

  res.status(200).json(userData);
});