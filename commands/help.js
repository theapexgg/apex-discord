const { SlashCommandBuilder } = require('discord.js');
const { createBaseEmbed } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show all available commands'),

  async execute(interaction) {
    const embed = createBaseEmbed({
      title: 'APEX Command Hub',
      description: 'Use these commands to play, get support, and manage the server.'
    }).addFields(
      {
        name: 'Player',
        value: [
          '`/onboarding` — Quick-start guide for new players',
          '`/suggest` — Submit a server improvement idea',
          '`/invites` — Check your invite reward progress',
          '`/leaderboard` — View the top 10 invite rankings',
          '`/verify start <ign>` — Link your Minecraft account to Discord',
          '`/verify status` — Check your verification status'
        ].join('\n'),
        inline: false
      },
      {
        name: 'Staff / Admin',
        value: [
          '`/announce` — Post a branded server announcement',
          '`/rules` — Post server rules embeds to #rules',
          '`/changelog` — Publish patch notes via a modal',
          '`/poll` — Create a reaction poll',
          '`/tickets` — Post the support ticket panel',
          '`/giveaway` — Start a giveaway',
          '`/reroll` — Reroll a giveaway winner by message ID',
          '`/addinvites` — Manually add bonus invites to a user',
          '`/syncinvites` — Recalculate invite totals from Discord',
          '`/verify unlink` — Remove a user\'s IGN verification'
        ].join('\n'),
        inline: false
      }
    );

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
