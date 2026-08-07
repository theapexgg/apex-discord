const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ChannelType
} = require('discord.js');
const { createBaseEmbed, responseContent } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tickets')
    .setDescription('Post the ticket panel')
    .addChannelOption(opt =>
      opt.setName('channel')
        .setDescription('Channel to post in')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    let target = interaction.options.getChannel('channel');
    if (!target && process.env.TICKET_PANEL_CHANNEL_ID) {
      target = await interaction.guild.channels
        .fetch(process.env.TICKET_PANEL_CHANNEL_ID)
        .catch(() => null);
    }
    if (!target) target = interaction.channel;

    const description = [
      '**Open a ticket with the right category for faster help.**',
      '',
      '• **Normal Tickets** — general support, account issues, staff help',
      '• **Appeals** — ban, mute, or punishment appeals',
      '• **Bug Reports** — gameplay or Discord bugs (include steps to reproduce)',
      '• **Feature Request** — ideas you want staff to review privately',
      '',
      'For public community voting on ideas, use `/suggest` instead.',
      '',
      '• Add your **IGN** and a clear summary',
      '• Include evidence (screenshots/video) when relevant',
      '• **Limit:** up to **3** open tickets per player',
      '• False/abusive tickets may be punished'
    ].join('\n');

    const embed = createBaseEmbed({
      title: 'Support Center',
      description
    })
      .addFields({
        name: 'Response Expectations',
        value: 'We will respond to your ticket as soon as possible',
        inline: false
      });

    const menu = new StringSelectMenuBuilder()
      .setCustomId('ticket_category')
      .setPlaceholder('Select ticket type...')
      .setMinValues(1)
      .setMaxValues(1)
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel('Normal Tickets')
          .setDescription('General support, account issues, or staff help')
          .setValue('normal')
          .setEmoji('🎫'),

        new StringSelectMenuOptionBuilder()
          .setLabel('Appeals')
          .setDescription('Appeal a ban, mute, or other punishment')
          .setValue('appeal')
          .setEmoji('⚖️'),

        new StringSelectMenuOptionBuilder()
          .setLabel('Bug Reports')
          .setDescription('Report gameplay or Discord bugs')
          .setValue('bug_report')
          .setEmoji('🐞'),

        new StringSelectMenuOptionBuilder()
          .setLabel('Feature Request')
          .setDescription('Private feature idea for staff review')
          .setValue('feature_request')
          .setEmoji('💡')
      );

    const row = new ActionRowBuilder().addComponents(menu);

    await target.send({ embeds: [embed], components: [row] });
    await interaction.editReply(responseContent('✅', `Ticket panel posted in ${target}`));
  }
};
