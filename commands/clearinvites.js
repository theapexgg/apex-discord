const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const {
  readInviteDb,
  writeInviteDb,
  clearAllInvites,
  clearUserInvites
} = require('../utils/inviteDb');
const { responseContent } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clearinvites')
    .setDescription('ADMIN: Clear invite stats for a user or everyone')
    .addUserOption((opt) =>
      opt.setName('user').setDescription('User to clear (omit to clear ALL)').setRequired(false)
    )
    .addBooleanOption((opt) =>
      opt
        .setName('confirm')
        .setDescription('Must be true to clear ALL invites')
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const user = interaction.options.getUser('user');
    const confirm = interaction.options.getBoolean('confirm') === true;
    const db = readInviteDb();

    if (!user) {
      if (!confirm) {
        return interaction.editReply(
          responseContent(
            '⚠️',
            'To wipe **all** invite data, run again with `confirm: True`. Or pass a `user` to clear one person.'
          )
        );
      }
      writeInviteDb(clearAllInvites(db));
      return interaction.editReply(responseContent('✅', 'Cleared **all** invite stats.'));
    }

    clearUserInvites(db, user.id);
    writeInviteDb(db);
    return interaction.editReply(
      responseContent('✅', `Cleared invite stats for **${user.tag}**.`)
    );
  }
};
