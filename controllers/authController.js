const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { getJwtSecret } = require('../middleware/authMiddleware');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeUser(row) {
  return {
    id: row.id,
    employeeId: row.employee_id,
    name: row.name,
    email: row.email,
    role: row.role,
    department: row.department,
    position: row.position || row.role,
    phone: row.phone || '',
    location: row.location || 'Chicago, IL',
    isActive: Boolean(row.is_active),
    lastLogin: row.last_login,
    createdAt: row.created_at,
  };
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function generateEmployeeCode() {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `EMP-${num}`;
}

async function register(req, res, next) {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const department = String(req.body.department || 'Operations').trim();
    const position = String(req.body.position || 'Team Member').trim();
    const phone = String(req.body.phone || '').trim();
    const location = String(req.body.location || 'Chicago, IL').trim();

    if (!name || name.length < 2) {
      return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid corporate email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const employeeId = generateEmployeeCode();
    // Self-registration always receives the standard non-admin role.
    const assignedRole = 'Employee';

    const [result] = await pool.query(
      `INSERT INTO users (employee_id, name, email, password_hash, role, department, position, phone, location, is_active, last_login)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
      [employeeId, name, email, passwordHash, assignedRole, department, position, phone || null, location]
    );

    const [createdRows] = await pool.query(
      `SELECT id, employee_id, name, email, role, department, position, phone, location, is_active, last_login, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [result.insertId]
    );

    const user = createdRows[0];
    const token = signToken(user);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
      });
    }
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!EMAIL_REGEX.test(email) || !password) {
      return res.status(400).json({ message: 'Valid email and password are required.' });
    }

    const [rows] = await pool.query(
      `SELECT id, employee_id, name, email, password_hash, role, department, position, phone, location, is_active, last_login, created_at
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email]
    );

    if (!rows.length) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({
        message: 'This account has been deactivated. Contact your administrator.',
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    await pool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);
    user.last_login = new Date().toISOString();

    const token = signToken(user);

    return res.status(200).json({
      message: 'Signed in successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res) {
  return res.status(200).json({
    user: sanitizeUser(req.user),
  });
}

async function updateProfile(req, res, next) {
  try {
    const name = String(req.body.name || req.user.name).trim();
    const department = String(req.body.department || req.user.department).trim();
    const position = String(req.body.position || req.user.position || req.user.role).trim();
    const phone = String(req.body.phone ?? req.user.phone ?? '').trim();
    const location = String(req.body.location || req.user.location || 'Chicago, IL').trim();

    if (!name || name.length < 2) {
      return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
    }

    await pool.query(
      `UPDATE users
       SET name = ?, department = ?, position = ?, phone = ?, location = ?
       WHERE id = ?`,
      [name, department, position, phone || null, location, req.user.id]
    );

    const [updatedRows] = await pool.query(
      `SELECT id, employee_id, name, email, role, department, position, phone, location, is_active, last_login, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [req.user.id]
    );

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: sanitizeUser(updatedRows[0]),
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Current password and new password are required.',
      });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({
        message: 'New password must be at least 8 characters long.',
      });
    }

    const [rows] = await pool.query(
      'SELECT password_hash FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
};
