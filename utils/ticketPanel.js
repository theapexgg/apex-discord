const {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder
} = require('discord.js');
const { createBaseEmbed } = require('./ui');

function buildSupportCenterEmbed() {
  return createBaseEmbed({
    title: 'Support Center',
    description: [
      'Open a private ticket and our staff will assist you.',
      '',
      '**Categories**',
      '• **Normal Support** — accounts, reports, and general assistance',
      '• **Appeals** — review of bans, mutes, or other punishments',
      '• **Bug Reports** — gameplay or Discord issues (include steps to reproduce)',
      '• **Feature Request** — private suggestions for staff review',
      '',
      'Public ideas for the community to vote on should use `/suggest`.',
      '',
      '**Before you open**',
      '• Include your **IGN** and a clear summary',
      '• Attach evidence (screenshots / video) when relevant',
      '• Maximum **3** open tickets per player',
      '• Abuse of the ticket system may result in punishment'
    ].join('\n')
  }).addFields({
    name: 'Response times',
    value: 'Staff respond as soon as they are available. Keep all follow-ups in your ticket channel.',
    inline: false
  });
}

/** Fresh select row — re-posting this clears Discord's sticky last selection. */
function buildTicketCategoryRow() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('ticket_category')
    .setPlaceholder('Select a category...')
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel('Normal Support')
        .setDescription('Accounts, reports, or general assistance')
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

  return new ActionRowBuilder().addComponents(menu);
}

module.exports = { buildTicketCategoryRow, buildSupportCenterEmbed };
