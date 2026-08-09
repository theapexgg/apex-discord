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

const DEFAULT_HELP_CHANNEL = '1450236356357001458';

module.exports = {
  data: new SlashCommandBuilder()
    .setName('helppanel')
    .setDescription('Post the #help info embed (appeal, report, support)')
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
    const helpId = process.env.HELP_CHANNEL_ID?.trim() || DEFAULT_HELP_CHANNEL;
    if (!target && helpId) {
      target = await interaction.guild.channels.fetch(helpId).catch(() => null);
    }
    if (!target) target = interaction.channel;

    if (!target?.isTextBased?.() || typeof target.send !== 'function') {
      return interaction.editReply(
        responseContent('❌', 'Target must be a text or announcement channel.')
      );
    }

    const ticketPanel =
      process.env.TICKET_PANEL_CHANNEL_ID?.trim() || helpId;
    const rulesId = process.env.RULES_CHANNEL_ID?.trim() || '1514344631230533692';

    const embed = new EmbedBuilder()
      .setColor(BRAND.colors.apex)
      .setTitle('Help & Support')
      .setDescription(
        [
          `Welcome to **${BRAND.name}** support.`,
          '',
          'Pick the right path below so staff can help you faster.'
        ].join('\n')
      )
      .addFields(
        {
          name: 'Appeal a punishment',
          value: [
            'Open an **Appeal** ticket from the support panel.',
            'Include your **IGN**, the punishment, when it happened, and why it should be reviewed.'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Report a player',
          value: [
            '**In-game:** use `/report`',
            '**Discord:** open a **Normal Support** ticket with evidence (screenshots / video).'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Bugs & feature ideas',
          value: [
            '**Bugs** — Bug Report ticket (steps to reproduce help a lot)',
            '**Public ideas** — use the Suggestions panel or `/suggest`',
            '**Private ideas** — Feature Request ticket'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Account & verify',
          value: [
            '`/verify start <ign>` — link Minecraft to Discord',
            '`/verify status` — check your link',
            '`/onboarding` — quick start guide'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Useful links',
          value: [
            `Rules — <#${rulesId}> · [theapex.gg/rules](${BRAND.rulesUrl})`,
            `Support panel — <#${ticketPanel}>`,
            `Website — [${BRAND.website.replace('https://', '')}](${BRAND.website})`,
            'Server IP — `play.theapex.gg`'
          ].join('\n'),
          inline: false
        }
      )
      .setFooter(brandFooter())
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Rules')
        .setStyle(ButtonStyle.Link)
        .setURL(BRAND.rulesUrl),
      new ButtonBuilder()
        .setLabel('Website')
        .setStyle(ButtonStyle.Link)
        .setURL(BRAND.website)
    );

    await target.send({ embeds: [embed], components: [row] });
    await interaction.editReply(responseContent('✅', `Help panel posted in ${target}.`));
  }
};
