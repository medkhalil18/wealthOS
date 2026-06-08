const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'wealthos.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS profiles (
    user_id INTEGER PRIMARY KEY,
    income REAL DEFAULT 0,
    savings REAL DEFAULT 0,
    debt REAL DEFAULT 0,
    age INTEGER DEFAULT 30,
    risk_tolerance TEXT DEFAULT 'moderate',
    allocation_strategy TEXT DEFAULT '502020',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    type TEXT NOT NULL,
    category TEXT NOT NULL,
    bucket TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    target REAL NOT NULL,
    current REAL DEFAULT 0,
    monthly REAL DEFAULT 0,
    months INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_tx_user_date ON transactions(user_id, date);
  CREATE INDEX IF NOT EXISTS idx_goals_user ON goals(user_id);
`);

// Prepared statements
const statements = {
  createUser: db.prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)'),
  getUserByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  getUserById: db.prepare('SELECT id, username, email, created_at FROM users WHERE id = ?'),
  createProfile: db.prepare('INSERT INTO profiles (user_id, income, savings, debt, age, risk_tolerance, allocation_strategy) VALUES (?, ?, ?, ?, ?, ?, ?)'),
  getProfile: db.prepare('SELECT * FROM profiles WHERE user_id = ?'),
  updateProfile: db.prepare(`UPDATE profiles SET income=?, savings=?, debt=?, age=?, risk_tolerance=?, allocation_strategy=?, updated_at=CURRENT_TIMESTAMP WHERE user_id=?`),
  deleteProfile: db.prepare('DELETE FROM profiles WHERE user_id = ?'),
  createTransaction: db.prepare('INSERT INTO transactions (user_id, date, description, amount, type, category, bucket) VALUES (?, ?, ?, ?, ?, ?, ?)'),
  getTransactions: db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC, created_at DESC'),
  deleteTransaction: db.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?'),
  clearTransactions: db.prepare('DELETE FROM transactions WHERE user_id = ?'),
  createGoal: db.prepare('INSERT INTO goals (user_id, name, target, current, monthly, months) VALUES (?, ?, ?, ?, ?, ?)'),
  getGoals: db.prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY created_at DESC'),
  deleteGoal: db.prepare('DELETE FROM goals WHERE id = ? AND user_id = ?'),
  clearGoals: db.prepare('DELETE FROM goals WHERE user_id = ?'),
  resetUserData: db.prepare('DELETE FROM transactions WHERE user_id = ?; DELETE FROM goals WHERE user_id = ?; UPDATE profiles SET income=0, savings=0, debt=0, age=30, risk_tolerance="moderate", allocation_strategy="502020" WHERE user_id = ?;')
};

function hashPassword(password) {
  return bcrypt.hashSync(password, 12);
}

function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

module.exports = {
  db,
  statements,
  hashPassword,
  verifyPassword
};
