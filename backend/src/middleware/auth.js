const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'jai-shivaray-kelivanam-secret-2025';

function signAdminToken(admin) {
  return jwt.sign(
    { id: admin.id, phone: admin.phone, role: admin.role, tokenType: 'admin' },
    JWT_SECRET,
    { expiresIn: '7d' },
  );
}

function signCustomerToken(phoneDigits) {
  return jwt.sign(
    { role: 'customer', tokenType: 'customer', phoneDigits },
    JWT_SECRET,
    { expiresIn: '12h' },
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.tokenType === 'customer' || decoded.role === 'customer') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    req.admin = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireCustomerAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Mobile verification required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'customer' || !decoded.phoneDigits) {
      return res.status(401).json({ error: 'Invalid customer session' });
    }
    req.customer = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Verification session expired. Please verify mobile OTP again.' });
  }
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = {
  signAdminToken,
  signCustomerToken,
  requireAuth,
  requireCustomerAuth,
  asyncHandler,
};
