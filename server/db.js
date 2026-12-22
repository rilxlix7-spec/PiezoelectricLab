/* SQLite data layer for PiezoLab */
'use strict';
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

function open(file) {
  file = file || process.env.DB_FILE || path.join(__dirname, '..', 'data', 'piezolab.db');
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  return db;
}
module.exports = { open };
