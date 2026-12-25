const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'jai-shivaray-kelivanam-secret-2025';

function signAdminToken(admin, sessionId = null) {
  const payload = {
    id: admin.id,
    phone: admin.phone,
    role: admin.role,
    tokenType: 'admin',
  };
  if (sessionId) {
    payload.sid = sessionId;
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

function signCustomerToken(phoneDigits) {
  return jwt.sign(
    { role: 'customer', tokenType: 'customer', phoneDigits },
    JWT_SECRET,
    { expiresIn: '12h' },
  );
}

async function requireAuth(req, res, next) {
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

    if (decoded.sid) {
      const [sessionRows] = await pool.query(
        'SELECT is_active, expires_at FROM admin_sessions WHERE session_id = ? AND admin_user_id = ? LIMIT 1',
        [decoded.sid, decoded.id],
      );
      if (
        !sessionRows.length ||
        !sessionRows[0].is_active ||
        new Date(sessionRows[0].expires_at) <= new Date()
      ) {
        return res.status(401).json({ error: 'Admin session logged out or expired. Please login again.' });
      }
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
