const express = require('express');
const { body, validationResult } = require('express-validator');
const { signToken } = require('../utils/jwt');
const {
  findByEmail,
  createUser,
  verifyPassword,
  toPublicUser,
} = require('../models/User');
const authenticate = require('../middleware/auth');

const router = express.Router();

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').trim().isEmail().withMessage('A valid email is required.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { name, email, password } = req.body;
      const existing = findByEmail(email);
      if (existing) {
        return res.status(409).json({ message: 'An account with that email already exists.' });
      }
      const user = await createUser({ name, email, password });
      const token = signToken({ sub: user.id });
      res.status(201).json({ token, user: toPublicUser(user) });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('A valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const user = findByEmail(email);
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }
      const valid = await verifyPassword(user, password);
      if (!valid) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }
      const token = signToken({ sub: user.id });
      res.json({ token, user: toPublicUser(user) });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
