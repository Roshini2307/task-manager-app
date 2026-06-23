const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const authenticate = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

// Emits a real-time event to the requesting user's private room.
// Every connected client for this user (other tabs/devices) gets the update,
// excluding the socket that triggered it (handled client-side via origin check
// is unnecessary here since we just rebroadcast to the whole room and let the
// frontend reconcile state idempotently).
function emitToUser(req, event, payload) {
  const io = req.app.get('io');
  if (io) {
    io.to(`user:${req.user.id}`).emit(event, payload);
  }
}

// GET /api/tasks
router.get('/', (req, res) => {
  const tasks = Task.getAllForUser(req.user.id);
  res.json({ tasks });
});

// GET /api/tasks/:id
router.get('/:id', (req, res) => {
  const task = Task.getById(req.params.id, req.user.id);
  if (!task) {
    return res.status(404).json({ message: 'Task not found.' });
  }
  res.json({ task });
});

// POST /api/tasks
router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('status').optional().isIn(Task.STATUSES).withMessage('Invalid status.'),
    body('priority').optional().isIn(Task.PRIORITIES).withMessage('Invalid priority.'),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid due date.'),
  ],
  handleValidation,
  (req, res) => {
    const task = Task.create(req.user.id, req.body);
    emitToUser(req, 'task:created', task);
    res.status(201).json({ task });
  }
);

// PUT /api/tasks/:id
router.put(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty.'),
    body('status').optional().isIn(Task.STATUSES).withMessage('Invalid status.'),
    body('priority').optional().isIn(Task.PRIORITIES).withMessage('Invalid priority.'),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid due date.'),
  ],
  handleValidation,
  (req, res) => {
    const task = Task.update(req.params.id, req.user.id, req.body);
    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }
    emitToUser(req, 'task:updated', task);
    res.json({ task });
  }
);

// DELETE /api/tasks/:id
router.delete('/:id', (req, res) => {
  const deleted = Task.remove(req.params.id, req.user.id);
  if (!deleted) {
    return res.status(404).json({ message: 'Task not found.' });
  }
  emitToUser(req, 'task:deleted', { id: req.params.id });
  res.json({ message: 'Task deleted successfully.' });
});

module.exports = router;
