const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

/**
 * Task shape:
 * {
 *   id, userId, title, description,
 *   status: 'todo' | 'in_progress' | 'done',
 *   priority: 'low' | 'medium' | 'high',
 *   dueDate, createdAt, updatedAt
 * }
 */

const STATUSES = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

function getAllForUser(userId) {
  return db
    .get('tasks')
    .filter({ userId })
    .sortBy('createdAt')
    .value()
    .reverse();
}

function getById(id, userId) {
  return db.get('tasks').find({ id, userId }).value();
}

function create(userId, data) {
  const now = new Date().toISOString();
  const task = {
    id: uuidv4(),
    userId,
    title: data.title,
    description: data.description || '',
    status: data.status && STATUSES.includes(data.status) ? data.status : 'todo',
    priority: data.priority && PRIORITIES.includes(data.priority) ? data.priority : 'medium',
    dueDate: data.dueDate || null,
    createdAt: now,
    updatedAt: now,
  };
  db.get('tasks').push(task).write();
  return task;
}

function update(id, userId, updates) {
  const task = getById(id, userId);
  if (!task) return null;

  const allowedFields = ['title', 'description', 'status', 'priority', 'dueDate'];
  const sanitized = {};
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      sanitized[field] = updates[field];
    }
  }

  if (sanitized.status && !STATUSES.includes(sanitized.status)) {
    delete sanitized.status;
  }
  if (sanitized.priority && !PRIORITIES.includes(sanitized.priority)) {
    delete sanitized.priority;
  }

  sanitized.updatedAt = new Date().toISOString();

  db.get('tasks').find({ id, userId }).assign(sanitized).write();
  return getById(id, userId);
}

function remove(id, userId) {
  const task = getById(id, userId);
  if (!task) return false;
  db.get('tasks').remove({ id, userId }).write();
  return true;
}

module.exports = {
  STATUSES,
  PRIORITIES,
  getAllForUser,
  getById,
  create,
  update,
  remove,
};
