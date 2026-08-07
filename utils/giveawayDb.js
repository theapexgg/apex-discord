const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/giveaways.json');

function ensureDbFile() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, '{}');
}

function readGiveawayDb() {
  ensureDbFile();
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function writeGiveawayDb(data) {
  ensureDbFile();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function getGiveawayById(db, messageId) {
  return db[messageId] || null;
}

function getAllActiveGiveaways(db) {
  return Object.values(db).filter(g => !g.ended && g.endsAt > Date.now());
}

module.exports = { readGiveawayDb, writeGiveawayDb, getGiveawayById, getAllActiveGiveaways };
