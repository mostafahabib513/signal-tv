'use strict';
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'signal.db');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA synchronous = NORMAL;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  pass_hash TEXT NOT NULL,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  package_id INTEGER,
  expires_at TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  note TEXT,
  created_at TEXT,
  last_login TEXT
);
CREATE TABLE IF NOT EXISTS packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price TEXT,
  note TEXT,
  sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  number INTEGER,
  category TEXT,
  logo TEXT,
  stream_url TEXT,
  package_ids TEXT DEFAULT '[]',
  active INTEGER DEFAULT 1,
  sort INTEGER DEFAULT 0,
  ext_id TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS library (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL DEFAULT 'movie',
  title TEXT NOT NULL,
  poster TEXT,
  backdrop TEXT,
  description TEXT,
  year TEXT,
  genre TEXT,
  rating TEXT,
  duration TEXT,
  stream_url TEXT,
  episodes TEXT DEFAULT '[]',
  package_ids TEXT DEFAULT '[]',
  kind TEXT NOT NULL DEFAULT 'vod',
  channel_name TEXT,
  recorded_at TEXT,
  expires_at TEXT,
  sort INTEGER DEFAULT 0,
  ext_id TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at TEXT,
  expires_at TEXT,
  ua TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT,
  actor TEXT,
  action TEXT,
  detail TEXT
);
`);

/* ---------- migrations ---------- */
function ensureColumn(table, col, decl) {
  try { db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${decl}`); } catch (e) { /* exists */ }
}
ensureColumn('channels', 'health', 'TEXT');
ensureColumn('channels', 'health_note', 'TEXT');
ensureColumn('channels', 'health_checked_at', 'TEXT');

/* ---------- helpers ---------- */
const nowISO = () => new Date().toISOString();

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(String(pw), salt, 64, { N: 16384, r: 8, p: 1 });
  return 'scrypt$' + salt.toString('base64') + '$' + h.toString('base64');
}
function verifyPassword(pw, stored) {
  try {
    const [algo, saltB64, hashB64] = String(stored).split('$');
    if (algo !== 'scrypt') return false;
    const salt = Buffer.from(saltB64, 'base64');
    const expected = Buffer.from(hashB64, 'base64');
    const got = crypto.scryptSync(String(pw), salt, expected.length, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(expected, got);
  } catch (e) { return false; }
}

function loadSecret() {
  const env = process.env.APP_SECRET;
  if (env && env.length >= 16) return env;
  const f = path.join(DATA_DIR, 'secret.key');
  try {
    const s = fs.readFileSync(f, 'utf8').trim();
    if (s.length >= 32) return s;
  } catch (e) {}
  const s = crypto.randomBytes(32).toString('hex');
  try { fs.writeFileSync(f, s, { mode: 0o600 }); } catch (e) {}
  return s;
}
const SECRET = loadSecret();
const KEY = crypto.createHash('sha256').update('signal-tv::' + SECRET).digest();
function encrypt(plain) {
  if (!plain) return '';
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const ct = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return 'v1:' + iv.toString('base64') + ':' + c.getAuthTag().toString('base64') + ':' + ct.toString('base64');
}
function decrypt(blob) {
  if (!blob) return '';
  try {
    const [v, ivB64, tagB64, ctB64] = String(blob).split(':');
    if (v !== 'v1') return '';
    const d = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(ivB64, 'base64'));
    d.setAuthTag(Buffer.from(tagB64, 'base64'));
    return Buffer.concat([d.update(Buffer.from(ctB64, 'base64')), d.final()]).toString('utf8');
  } catch (e) { return ''; }
}
function mask(secret) {
  if (!secret) return '';
  return '•'.repeat(Math.min(12, Math.max(6, String(secret).length)));
}

/* ---------- settings ---------- */
const getSetting = (k, dflt = '') => {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(k);
  return r ? r.value : dflt;
};
const setSetting = (k, v) => {
  db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, v == null ? '' : String(v));
};

/* ---------- revision counter (for backup ordering) ---------- */
function bumpRev() {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get('rev');
  const next = (r ? Number(r.value) : 0) + 1;
  setSetting('rev', String(next));
  return next;
}
const getRev = () => Number(getSetting('rev', '0') || 0);

/* ---------- generic table dump / restore ---------- */
const TABLES = ['users', 'packages', 'channels', 'library', 'sessions', 'settings', 'logs'];
function dumpAll() {
  const out = { rev: getRev(), dumped_at: nowISO(), tables: {} };
  for (const t of TABLES) out.tables[t] = db.prepare('SELECT * FROM ' + t).all();
  return out;
}
function restoreAll(snap) {
  if (!snap || !snap.tables) return false;
  db.exec('BEGIN');
  try {
    for (const t of TABLES) {
      if (!Array.isArray(snap.tables[t])) continue;
      db.exec('DELETE FROM ' + t);
      const rows = snap.tables[t];
      if (!rows.length) continue;
      const cols = Object.keys(rows[0]);
      const stmt = db.prepare('INSERT INTO ' + t + ' (' + cols.join(',') + ') VALUES (' + cols.map(() => '?').join(',') + ')');
      for (const row of rows) stmt.run(...cols.map(c => row[c] === undefined ? null : row[c]));
    }
    db.exec('COMMIT');
    return true;
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch (_) {}
    console.error('restore failed:', e.message);
    return false;
  }
}

function log(actor, action, detail) {
  db.prepare('INSERT INTO logs(ts,actor,action,detail) VALUES(?,?,?,?)').run(nowISO(), actor || '', action || '', detail || '');
}

function isEmpty() {
  const r = db.prepare('SELECT COUNT(*) AS c FROM users').get();
  return !r || Number(r.c) === 0;
}

module.exports = {
  db, DATA_DIR, DB_PATH, nowISO, hashPassword, verifyPassword,
  encrypt, decrypt, mask, getSetting, setSetting, bumpRev, getRev,
  dumpAll, restoreAll, log, isEmpty,
};
