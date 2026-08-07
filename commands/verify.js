const { SlashCommandBuilder } = require('discord.js');
const {
  handleVerifyStart,
  handleVerifyStatus,
  handleVerifyUnlink
} = require('../handlers/verifyHandler');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Link your Discord account to your Minecraft IGN')
    .addSubcommand(sub =>
      sub
        .setName('start')
        .setDescription('Start the IGN verification process')
        .addStringOption(opt =>
          opt
            .setName('ign')
            .setDescription('Your Minecraft in-game name')
            .setRequired(true)
            .setMinLength(3)
            .setMaxLength(16)
        )
    )
    .addSubcommand(sub =>
      sub.setName('status').setDescription('Check your current verification status')
    )
    .addSubcommand(sub =>
      sub
        .setName('unlink')
        .setDescription('Remove a player\'s IGN verification — admin only')
        .addUserOption(opt =>
          opt.setName('user').setDescription('User to unlink').setRequired(true)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'start') return handleVerifyStart(interaction);
    if (sub === 'status') return handleVerifyStatus(interaction);
    if (sub === 'unlink') return handleVerifyUnlink(interaction);
  }
};
