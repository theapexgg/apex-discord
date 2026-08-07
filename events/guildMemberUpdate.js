const { ensureMemberRole } = require('../utils/memberRole');

module.exports = {
  name: 'guildMemberUpdate',
  async execute(oldMember, newMember) {
    // Membership Screening finished → assign Member role
    if (oldMember.pending && !newMember.pending) {
      await ensureMemberRole(newMember);
    }
  }
};
