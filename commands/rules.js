const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType
} = require('discord.js');
const { responseContent } = require('../utils/ui');
const { buildRulesEmbeds } = require('../utils/rulesContent');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rules')
    .setDescription('Post the server rules embeds')
    .addChannelOption(opt =>
      opt.setName('channel')
        .setDescription('Channel to post in (defaults to RULES_CHANNEL_ID)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    let target = interaction.options.getChannel('channel');
    if (!target && process.env.RULES_CHANNEL_ID) {
      target = await interaction.guild.channels
        .fetch(process.env.RULES_CHANNEL_ID.trim())
        .catch(() => null);
    }
    if (!target) target = interaction.channel;

    if (!target?.isTextBased?.() || typeof target.send !== 'function') {
      return interaction.editReply(
        responseContent('❌', 'Target must be a text or announcement channel.')
      );
    }

    try {
      const embeds = buildRulesEmbeds();
      const messages = [];

      // One embed per message keeps #rules readable when scrolling.
      for (const embed of embeds) {
        const msg = await target.send({ embeds: [embed] });
        messages.push(msg);
      }

      await interaction.editReply(
        responseContent('✅', `Posted **${embeds.length}** rules sections in ${target}.`)
      );
    } catch (error) {
      console.error('Rules post error:', error);
      await interaction.editReply(
        responseContent('❌', 'Failed to post rules. Check bot permissions in that channel.')
      );
    }
  }
};
