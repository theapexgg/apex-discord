const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/verifications.json');

function ensureDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, '{}', 'utf8');
}

function readVerifyDb() {
  ensureDb();
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function writeVerifyDb(db) {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function getByDiscordId(db, discordId) {
  return db[discordId] || null;
}

module.exports = { readVerifyDb, writeVerifyDb, getByDiscordId };
