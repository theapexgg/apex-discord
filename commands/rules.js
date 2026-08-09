const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const { BRAND, brandFooter, responseContent } = require('../utils/ui');

const DEFAULT_RULES_CHANNEL = '1514344631230533692';

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rules')
    .setDescription('Post the rules embed (link to theapex.gg/rules)')
    .addChannelOption((opt) =>
      opt
        .setName('channel')
        .setDescription('Channel to post in')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    let target = interaction.options.getChannel('channel');
    const rulesChannelId = process.env.RULES_CHANNEL_ID?.trim() || DEFAULT_RULES_CHANNEL;
    if (!target && rulesChannelId) {
      target = await interaction.guild.channels.fetch(rulesChannelId).catch(() => null);
    }
    if (!target) target = interaction.channel;

    if (!target?.isTextBased?.() || typeof target.send !== 'function') {
      return interaction.editReply(
        responseContent('❌', 'Target must be a text or announcement channel.')
      );
    }

    const helpId =
      process.env.HELP_CHANNEL_ID?.trim() ||
      process.env.TICKET_PANEL_CHANNEL_ID?.trim() ||
      '1450236356357001458';

    const embed = new EmbedBuilder()
      .setColor(BRAND.colors.apex)
      .setTitle('Server Rules')
      .setDescription(
        [
          `Play fair. Respect players and staff. **Staff decisions are final.**`,
          '',
          `Full rules live on our website — always up to date:`,
          `**[theapex.gg/rules](${BRAND.rulesUrl})**`,
          '',
          `Questions, reports, or appeals? Head to <#${helpId}>.`
        ].join('\n')
      )
      .setFooter(brandFooter())
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Read the rules')
        .setStyle(ButtonStyle.Link)
        .setURL(BRAND.rulesUrl)
    );

    await target.send({ embeds: [embed], components: [row] });
    await interaction.editReply(responseContent('✅', `Rules embed posted in ${target}.`));
  }
};
