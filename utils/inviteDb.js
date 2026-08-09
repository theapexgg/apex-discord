const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../data/invites.json');

function emptyUser() {
  return { joins: 0, leaves: 0, bonus: 0, total: 0 };
}

function normalizeUser(raw = {}) {
  const joins = Number(raw.joins ?? raw.total ?? 0) || 0;
  const leaves = Number(raw.leaves ?? 0) || 0;
  const bonus = Number(raw.bonus ?? 0) || 0;
  const total = Number(raw.total ?? joins) || 0;
  return { joins, leaves, bonus, total };
}

function ensureMeta(db) {
  if (!db._meta || typeof db._meta !== 'object') db._meta = {};
  if (!db._meta.invitees || typeof db._meta.invitees !== 'object') db._meta.invitees = {};
  return db;
}

function readInviteDb() {
  if (!fs.existsSync(DB_FILE)) return ensureMeta({});
  try {
    return ensureMeta(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
  } catch {
    return ensureMeta({});
  }
}

function writeInviteDb(db) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  writeInviteDbRaw(ensureMeta(db));
}

function writeInviteDbRaw(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function getUserInvites(db, userId) {
  return normalizeUser(db[userId]);
}

function ensureUser(db, userId) {
  if (!db[userId] || userId === '_meta') {
    if (userId === '_meta') return emptyUser();
    db[userId] = emptyUser();
  } else {
    db[userId] = normalizeUser(db[userId]);
  }
  return db[userId];
}

/** Valid invites used for rewards / leaderboard (anti-fake). */
function validInvites(data) {
  const u = normalizeUser(data);
  return Math.max(0, u.joins - u.leaves) + u.bonus;
}

function recordJoin(db, inviteeId, inviterId, code) {
  ensureMeta(db);
  const user = ensureUser(db, inviterId);
  user.joins += 1;
  user.total = user.joins;
  db[inviterId] = user;
  db._meta.invitees[inviteeId] = {
    inviterId,
    code: code || null,
    joinedAt: Date.now(),
    leftAt: null
  };
}

function recordLeave(db, inviteeId) {
  ensureMeta(db);
  const link = db._meta.invitees[inviteeId];
  if (!link || link.leftAt) return null;
  link.leftAt = Date.now();
  const user = ensureUser(db, link.inviterId);
  user.leaves += 1;
  db[link.inviterId] = user;
  return link.inviterId;
}

function getInviterFor(db, inviteeId) {
  ensureMeta(db);
  return db._meta.invitees[inviteeId] || null;
}

function clearAllInvites(db) {
  return ensureMeta({});
}

function clearUserInvites(db, userId) {
  ensureMeta(db);
  delete db[userId];
  for (const [inviteeId, link] of Object.entries(db._meta.invitees)) {
    if (link.inviterId === userId) delete db._meta.invitees[inviteeId];
  }
}

function inviterEntries(db) {
  return Object.entries(db)
    .filter(([id]) => id !== '_meta')
    .map(([id, data]) => ({ id, ...normalizeUser(data), valid: validInvites(data) }));
}

module.exports = {
  DB_FILE,
  emptyUser,
  normalizeUser,
  readInviteDb,
  writeInviteDb,
  getUserInvites,
  ensureUser,
  validInvites,
  recordJoin,
  recordLeave,
  getInviterFor,
  clearAllInvites,
  clearUserInvites,
  inviterEntries
};
