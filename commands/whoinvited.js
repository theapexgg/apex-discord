const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readInviteDb, getInviterFor } = require('../utils/inviteDb');
const { BRAND, brandFooter, responseContent } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('whoinvited')
    .setDescription('See who invited a member')
    .addUserOption((opt) =>
      opt.setName('user').setDescription('Member to look up').setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const user = interaction.options.getUser('user');
    const link = getInviterFor(readInviteDb(), user.id);

    if (!link?.inviterId) {
      return interaction.editReply(
        responseContent(
          'ℹ️',
          `No invite record for **${user.tag}**. They may have joined via vanity, before tracking, or while the bot was offline.`
        )
      );
    }

    const embed = new EmbedBuilder()
      .setColor(BRAND.colors.apex)
      .setTitle('Invite lookup')
      .addFields(
        { name: 'Member', value: `<@${user.id}>`, inline: true },
        { name: 'Invited by', value: `<@${link.inviterId}>`, inline: true },
        { name: 'Code', value: link.code ? `\`${link.code}\`` : '*unknown*', inline: true },
        {
          name: 'Joined',
          value: link.joinedAt ? `<t:${Math.floor(link.joinedAt / 1000)}:F>` : '*unknown*',
          inline: true
        },
        {
          name: 'Left',
          value: link.leftAt ? `<t:${Math.floor(link.leftAt / 1000)}:R>` : 'Still in server',
          inline: true
        }
      )
      .setFooter(brandFooter())
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  }
};
