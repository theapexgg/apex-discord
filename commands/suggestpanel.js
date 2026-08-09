const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType
} = require('discord.js');
const { responseContent } = require('../utils/ui');
const {
  buildSuggestPanelEmbed,
  buildSuggestPanelRow
} = require('../handlers/suggestionHandler');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggestpanel')
    .setDescription('Post the suggestions panel (button to submit)')
    .addChannelOption((opt) =>
      opt
        .setName('channel')
        .setDescription('Channel to post in (defaults to suggestion channel)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    let target = interaction.options.getChannel('channel');
    if (!target && process.env.SUGGESTION_CHANNEL_ID) {
      target = await interaction.guild.channels
        .fetch(process.env.SUGGESTION_CHANNEL_ID.trim())
        .catch(() => null);
    }
    if (!target) target = interaction.channel;

    if (!target?.isTextBased?.() || typeof target.send !== 'function') {
      return interaction.editReply(
        responseContent('❌', 'Target must be a text or announcement channel (not a forum).')
      );
    }

    await target.send({
      embeds: [buildSuggestPanelEmbed()],
      components: [buildSuggestPanelRow()]
    });

    await interaction.editReply(responseContent('✅', `Suggestion panel posted in ${target}.`));
  }
};
