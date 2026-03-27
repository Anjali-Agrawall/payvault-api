const User = require('../models/user');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../services/tokenService');
const logger = require('../utils/logger');

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'name, email, and password are required.' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered.' });

    const user = await User.create({ name, email, password });
    const accessToken  = signAccessToken({ id: user._id, email: user.email, isAdmin: user.isAdmin });
    const refreshToken = signRefreshToken({ id: user._id });
    user.refreshToken  = refreshToken;
    await user.save({ validateBeforeSave: false });
    logger.info('New user registered: ' + email);
    res.status(201).json({ message: 'Account created!', accessToken, refreshToken,
      user: { id: user._id, name: user.name, email: user.email, balance: user.balance } });
  } catch (err) { next(err); }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'email and password are required.' });
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ error: 'Invalid email or password.' });
    const accessToken  = signAccessToken({ id: user._id, email: user.email, isAdmin: user.isAdmin });
    const refreshToken = signRefreshToken({ id: user._id });
    user.refreshToken  = refreshToken;
    await user.save({ validateBeforeSave: false });
    logger.info('User logged in: ' + email);
    res.json({ message: 'Login successful!', accessToken, refreshToken,
      user: { id: user._id, name: user.name, email: user.email, balance: user.balance } });
  } catch (err) { next(err); }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ error: 'Refresh token required.' });
    const decoded = verifyRefreshToken(refreshToken);
    const user    = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken)
      return res.status(403).json({ error: 'Invalid refresh token.' });
    const newAccessToken  = signAccessToken({ id: user._id, email: user.email, isAdmin: user.isAdmin });
    const newRefreshToken = signRefreshToken({ id: user._id });
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });
    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    if (err.name === 'TokenExpiredError')
      return res.status(403).json({ error: 'Refresh token expired. Please login again.' });
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { refreshToken: null });
    res.json({ message: 'Logged out successfully.' });
  } catch (err) { next(err); }
};

module.exports = { register, login, refresh, logout };
