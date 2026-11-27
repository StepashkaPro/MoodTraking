const Database = require('better-sqlite3');
const db = new Database('./mood.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    date TEXT NOT NULL,
    score INTEGER NOT NULL,
    answers_json TEXT,
    UNIQUE(user_id, date)
  );
`);

module.exports = db;