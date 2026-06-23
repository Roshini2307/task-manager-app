const fs = require('fs');
const FileSync = require('lowdb/adapters/FileSync');
const lowdb = require('lowdb');
const path = require('path');

const dataDir = path.join(__dirname, '..', '..', 'data');
const dbFile = path.join(dataDir, 'db.json');

// lowdb's FileSync adapter expects the file to already exist — it does not
// create missing directories or files on its own (this bites people on a
// fresh clone/extract, especially on Windows). Create both here so the app
// works out of the box regardless of OS.
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(dbFile)) {
  fs.writeFileSync(dbFile, JSON.stringify({ users: [], tasks: [] }, null, 2));
}

const adapter = new FileSync(dbFile);
const db = lowdb(adapter);

// Seed default structure if the file is empty (e.g. was created as "{}")
db.defaults({ users: [], tasks: [] }).write();

module.exports = db;
