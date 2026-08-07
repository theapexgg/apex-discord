const fs = require("fs");
const path = require("path");

const DB_FILE = path.join(__dirname, "..", "data", "tickets.json");

function ensureDb() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "{}", "utf8");
}

function readDb() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDb(db) {
  ensureDb();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

const MAX_TICKETS_PER_USER = 3;

function getActiveTicketsByUser(db, userId) {
  return Object.values(db).filter(
    (t) => t.openerId === userId && t.status !== "deleted" && t.status !== "closed"
  );
}

function getTicketByChannel(db, channelId) {
  return Object.values(db).find((t) => t.channelId === channelId && t.status !== "deleted");
}

module.exports = {
  readDb,
  writeDb,
  getActiveTicketsByUser,
  getTicketByChannel,
  MAX_TICKETS_PER_USER
};
