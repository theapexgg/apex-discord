const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readInviteDb, writeInviteDb, ensureUser } = require('../utils/inviteDb');
const { responseContent } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('addinvites')
    .setDescription('ADMIN: Add or remove bonus invites for a user')
    .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true))
    .addIntegerOption((opt) =>
      opt.setName('amount').setDescription('Amount (negative to subtract)').setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const user = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');

    const db = readInviteDb();
    const row = ensureUser(db, user.id);
    row.bonus += amount;
    db[user.id] = row;
    writeInviteDb(db);

    const verb = amount >= 0 ? 'Added' : 'Removed';
    await interaction.editReply(
      responseContent(
        '✅',
        `${verb} **${Math.abs(amount)}** bonus invite${Math.abs(amount) === 1 ? '' : 's'} ${amount >= 0 ? 'to' : 'from'} **${user.tag}** (bonus now **${row.bonus}**).`
      )
    );
  }
};
