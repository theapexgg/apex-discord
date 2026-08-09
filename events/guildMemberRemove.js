const { readInviteDb, writeInviteDb, recordLeave } = require('../utils/inviteDb');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member) {
    try {
      const db = readInviteDb();
      const inviterId = recordLeave(db, member.id);
      if (inviterId) writeInviteDb(db);
    } catch (err) {
      console.error('[guildMemberRemove] invite leave tracking failed:', err.message);
    }
  }
};
