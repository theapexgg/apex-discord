const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { readInviteDb, inviterEntries } = require('../utils/inviteDb');
const { BRAND, brandFooter, responseContent } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('View top 10 inviters (valid invites)'),

  async execute(interaction, client) {
    await interaction.deferReply();

    try {
      const db = readInviteDb();
      const sorted = inviterEntries(db)
        .filter((e) => e.valid > 0)
        .sort((a, b) => b.valid - a.valid)
        .slice(0, 10);

      if (sorted.length === 0) {
        return interaction.editReply(
          responseContent('ℹ️', 'No invite data yet. Joins are tracked automatically.')
        );
      }

      const lines = [];
      for (let i = 0; i < sorted.length; i++) {
        const user = await client.users.fetch(sorted[i].id).catch(() => null);
        const name = user ? user.username : 'Unknown';
        const e = sorted[i];
        lines.push(
          `**#${i + 1}** ${name} — **${e.valid}** valid *(${e.joins} joins / ${e.leaves} leaves)*`
        );
      }

      const embed = new EmbedBuilder()
        .setColor(BRAND.colors.apex)
        .setTitle('Invite Leaderboard')
        .setDescription(lines.join('\n'))
        .setFooter(brandFooter())
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error(error);
      await interaction.editReply(responseContent('❌', 'Error loading leaderboard.'));
    }
  }
};
