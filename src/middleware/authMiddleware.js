const { verifyAccessToken } = require('../services/tokenService');

const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized', message: 'No token provided.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'TokenExpired', message: 'Access token expired. Please refresh.' });
    }
    res.status(403).json({ error: 'Forbidden', message: 'Invalid token.' });
  }
};

const isAdmin = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: 'Forbidden', message: 'Admin access required.' });
  }
  next();
};

module.exports = { authenticate, isAdmin };
