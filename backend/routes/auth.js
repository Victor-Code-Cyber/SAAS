import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateToken, hashPassword, comparePassword, generateToken } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDatabase } from '../database/init.js';

const router = express.Router();

// Validation rules
const registerValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').trim().isLength({ min: 1 }),
  body('lastName').trim().isLength({ min: 1 })
];

const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
];

// Register new user
router.post('/register', registerValidation, asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { email, password, firstName, lastName } = req.body;
  const db = await getDatabase();

  // Check if user already exists
  const existingUser = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existingUser) {
    return res.status(409).json({ error: 'User already exists' });
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user
  const result = await db.run(`
    INSERT INTO users (username, email, password_hash, created_at)
    VALUES (?, ?, ?, datetime('now'))
  `, [email, email, hashedPassword]);

  const userId = result.lastID;

  // Get created user
  const user = await db.get('SELECT id, username, email FROM users WHERE id = ?', [userId]);

  // Generate token
  const token = generateToken(user);

  res.status(201).json({
    message: 'User registered successfully',
    user: {
      id: user.id,
      email: user.email,
      username: user.username
    },
    token
  });
}));

// Login user
router.post('/login', loginValidation, asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { email, password } = req.body;
  const db = await getDatabase();

  // Find user
  const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Check password
  const isValidPassword = await comparePassword(password, user.password_hash);
  if (!isValidPassword) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Generate token
  const token = generateToken(user);

  res.json({
    message: 'Login successful',
    user: {
      id: user.id,
      email: user.email,
      username: user.username
    },
    token
  });
}));

  // Get user profile
  router.get('/profile', authenticateToken, asyncHandler(async (req, res) => {
    const db = await getDatabase();
    const user = await db.get('SELECT id, username, email, created_at FROM users WHERE id = ?', [req.user.id]);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        createdAt: user.created_at
      }
    });
  }));

// Update user profile
router.put('/profile', authenticateToken, [
  body('username').optional().trim().isLength({ min: 1 })
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { username } = req.body;
  const db = await getDatabase();

  if (!username) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  await db.run(`
    UPDATE users 
    SET username = ?, updated_at = datetime('now')
    WHERE id = ?
  `, [username, req.user.id]);

  // Get updated user
  const user = await db.get('SELECT id, username, email FROM users WHERE id = ?', [req.user.id]);

  res.json({
    message: 'Profile updated successfully',
    user: {
      id: user.id,
      email: user.email,
      username: user.username
    }
  });
}));

// Change password
router.put('/change-password', authenticateToken, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 })
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { currentPassword, newPassword } = req.body;
  const db = await getDatabase();

  // Get current user with password
  const user = await db.get('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // Verify current password
  const isValidPassword = await comparePassword(currentPassword, user.password_hash);
  if (!isValidPassword) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  // Hash new password
  const hashedNewPassword = await hashPassword(newPassword);

  // Update password
  await db.run('UPDATE users SET password_hash = ?, updated_at = datetime("now") WHERE id = ?', [hashedNewPassword, req.user.id]);

  res.json({ message: 'Password changed successfully' });
}));

export default router; 