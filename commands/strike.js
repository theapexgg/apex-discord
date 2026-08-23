const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { createBaseEmbed, responseContent } = require('../utils/ui');

const DEFAULT_STRIKES_CHANNEL = '1539782929503227964';

async function resolveStrikesChannel(guild) {
  const configuredId =
    process.env.STRIKES_CHANNEL_ID?.trim() || DEFAULT_STRIKES_CHANNEL;

  const channel = await guild.channels.fetch(configuredId).catch(() => null);
  if (channel?.isTextBased() && typeof channel.send === 'function') return channel;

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
    .addStringOption((option) =>
      option
        .setName('player')
        .setDescription('Player name / IGN (not a Discord mention)')
        .setRequired(true)
        .setMaxLength(80)
    )
    .addStringOption((option) =>
      option
        .setName('team')
        .setDescription('Team / clan name')
        .setRequired(true)
        .setMaxLength(80)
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
      const player = interaction.options.getString('player', true).trim();
      const team = interaction.options.getString('team', true).trim();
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
          `**Team:** ${team}`,
          `**Violation:** ${violation}`,
          `**Punishment:** ${punishment}`
        ].join('\n')
      });

      const message = await targetChannel.send({
        embeds: [embed],
        allowedMentions: { parse: [] }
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
