const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createBaseEmbed, responseContent } = require('../utils/ui');

async function resolveStrikesChannel(guild) {
  const configuredId = process.env.STRIKES_CHANNEL_ID?.trim();
  if (configuredId) {
    const channel = await guild.channels.fetch(configuredId).catch(() => null);
    if (channel?.isTextBased() && typeof channel.send === 'function') return channel;
  }

  return (
    guild.channels.cache.find(
      (ch) =>
        ch.name === 'strikes' &&
        ch.isTextBased?.() &&
        typeof ch.send === 'function'
    ) || null
  );
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('strike')
    .setDescription('Post a strike notice in #strikes')
    .addUserOption((option) =>
      option.setName('player').setDescription('Player to strike').setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('violation')
        .setDescription('What they did')
        .setRequired(true)
        .setMaxLength(1024)
    )
    .addStringOption((option) =>
      option
        .setName('punishment')
        .setDescription('Ban, points penalty, etc.')
        .setRequired(true)
        .setMaxLength(1024)
    )
    .addStringOption((option) =>
      option
        .setName('context')
        .setDescription('Title prefix (default: Cheating Ladder)')
        .setRequired(false)
        .setMaxLength(80)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    try {
      const player = interaction.options.getUser('player', true);
      const violation = interaction.options.getString('violation', true);
      const punishment = interaction.options.getString('punishment', true);
      const context = (interaction.options.getString('context') || 'Cheating Ladder').trim();

      const targetChannel = await resolveStrikesChannel(interaction.guild);
      if (!targetChannel) {
        return interaction.editReply(
          responseContent('❌', 'Could not find #strikes. Set `STRIKES_CHANNEL_ID` on the bot.')
        );
      }

      const embed = createBaseEmbed({
        type: 'warning',
        title: `${context} – Strike`,
        description: [
          `**Player:** ${player}`,
          `**Violation:** ${violation}`,
          `**Punishment:** ${punishment}`
        ].join('\n')
      });

      const message = await targetChannel.send({
        content: `${player}`,
        embeds: [embed],
        allowedMentions: { users: [player.id] }
      });

      await interaction.editReply(
        responseContent('✅', `Posted in ${targetChannel}. [View](${message.url})`)
      );
    } catch (error) {
      console.error('Strike error:', error);
      await interaction.editReply(responseContent('❌', 'Failed to post the strike.'));
    }
  }
};
