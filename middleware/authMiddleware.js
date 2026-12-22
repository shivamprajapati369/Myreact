const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET environment variable must be configured (at least 16 characters).');
  }
  return secret;
}

async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required. Please sign in to continue.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        message: 'Authentication token is missing.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      return res.status(401).json({
        message: 'Invalid or expired session. Please sign in again.',
      });
    }

    const [rows] = await pool.query(
      `SELECT id, employee_id, name, email, role, department, position, phone, location, is_active, last_login, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [decoded.sub]
    );

    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({
        message: 'Account not found or inactive.',
      });
    }

    req.user = rows[0];
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'You do not have permission to perform this action.',
      });
    }
    return next();
  };
}

module.exports = {
  protect,
  requireRole,
  getJwtSecret,
};
