require('dotenv').config();
const db = require('../config/db');
const { createUser, findByEmail } = require('../models/User');
const Task = require('../models/Task');

async function seed() {
  const email = 'demo@example.com';
  let user = findByEmail(email);

  if (!user) {
    user = await createUser({ name: 'Demo User', email, password: 'demo1234' });
    console.log(`Created demo user: ${email} / demo1234`);
  } else {
    console.log('Demo user already exists, skipping user creation.');
  }

  const existingTasks = Task.getAllForUser(user.id);
  if (existingTasks.length === 0) {
    Task.create(user.id, {
      title: 'Design the onboarding flow',
      description: 'Sketch wireframes for the first-run experience.',
      status: 'in_progress',
      priority: 'high',
      dueDate: new Date(Date.now() + 2 * 86400000).toISOString(),
    });
    Task.create(user.id, {
      title: 'Set up CI pipeline',
      description: 'Run tests and lint on every pull request.',
      status: 'todo',
      priority: 'medium',
      dueDate: new Date(Date.now() + 5 * 86400000).toISOString(),
    });
    Task.create(user.id, {
      title: 'Write project README',
      description: 'Document setup steps for new contributors.',
      status: 'done',
      priority: 'low',
      dueDate: null,
    });
    console.log('Seeded 3 sample tasks.');
  } else {
    console.log('Tasks already exist for demo user, skipping task seeding.');
  }

  console.log('Done.');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
