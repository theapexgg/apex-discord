/**
 * Assign the configured Member role once the user is past Membership Screening.
 * Discord blocks role adds while member.pending === true (rules gate).
 */
async function ensureMemberRole(member) {
  const roleId = process.env.MEMBER_ROLE_ID;
  if (!roleId || !member || member.user?.bot) return false;

  if (member.pending) {
    console.log(`[member-role] skip ${member.user.tag} — still pending screening`);
    return false;
  }

  if (member.roles.cache.has(roleId)) return true;

  try {
    await member.roles.add(roleId, 'Auto Member role on join');
    console.log(`[member-role] added Member to ${member.user.tag}`);
    return true;
  } catch (err) {
    console.error(`[member-role] failed for ${member.user?.tag}: ${err.message}`);
    return false;
  }
}

module.exports = { ensureMemberRole };
