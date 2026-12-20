const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'jai-shivaray-kelivanam-secret-2025';

function signAdminToken(admin) {
  return jwt.sign(
    { id: admin.id, phone: admin.phone, role: admin.role },
    JWT_SECRET,
    { expiresIn: '7d' },
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = {
  signAdminToken,
  requireAuth,
  asyncHandler,
};
