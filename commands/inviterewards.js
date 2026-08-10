const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { buildInviteRewardsEmbed } = require('../utils/inviteRewards');
const { responseContent } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('inviterewards')
    .setDescription('DM yourself the Invite Rewards embed (private — nothing posted to the server)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const embed = buildInviteRewardsEmbed();

    try {
      await interaction.user.send({ embeds: [embed] });
      await interaction.editReply(
        responseContent(
          '✅',
          'Sent to your DMs — copy/repost into #events as you like.'
        )
      );
    } catch {
      await interaction.editReply({
        content: responseContent(
          '⚠️',
          'Could not DM you (DMs closed?). Showing the embed here instead — only you can see this.'
        ),
        embeds: [embed]
      });
    }
  }
};
