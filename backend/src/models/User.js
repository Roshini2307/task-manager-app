const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');

const SALT_ROUNDS = 10;

/**
 * User shape:
 * { id, name, email, passwordHash, createdAt }
 */

function findByEmail(email) {
  return db.get('users').find({ email: email.toLowerCase() }).value();
}

function findById(id) {
  return db.get('users').find({ id }).value();
}

async function createUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = {
    id: uuidv4(),
    name,
    email: email.toLowerCase(),
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  db.get('users').push(user).write();
  return user;
}

async function verifyPassword(user, password) {
  return bcrypt.compare(password, user.passwordHash);
}

function toPublicUser(user) {
  if (!user) return null;
  const { passwordHash, ...publicUser } = user;
  return publicUser;
}

module.exports = {
  findByEmail,
  findById,
  createUser,
  verifyPassword,
  toPublicUser,
};
