const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const {
  readInviteDb,
  writeInviteDb,
  ensureUser,
  normalizeUser
} = require('../utils/inviteDb');
const { responseContent } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('syncinvites')
    .setDescription('ADMIN: Recalculate join totals from Discord invite uses')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const guild = interaction.guild;
    if (!guild) return interaction.editReply('No guild context.');

    try {
      const invites = await guild.invites.fetch();
      const totals = new Map();

      invites.forEach((inv) => {
        const inviterId = inv.inviterId;
        if (!inviterId) return;
        totals.set(inviterId, (totals.get(inviterId) || 0) + (inv.uses ?? 0));
      });

      const db = readInviteDb();

      for (const [userId, totalUses] of totals.entries()) {
        const user = ensureUser(db, userId);
        user.joins = totalUses;
        user.total = totalUses;
        // Keep leaves & bonus — sync only refreshes join counts from Discord
        db[userId] = normalizeUser(user);
      }

      writeInviteDb(db);
      await interaction.editReply(
        responseContent('✅', `Synced invite uses for **${totals.size}** inviters in **${guild.name}**.`)
      );
    } catch (error) {
      console.error(error);
      await interaction.editReply(responseContent('❌', 'Error syncing invites.'));
    }
  }
};
