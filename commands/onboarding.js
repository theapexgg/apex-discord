const { SlashCommandBuilder } = require('discord.js');
const { createBaseEmbed, BRAND } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('onboarding')
    .setDescription('Show quick start guide for APEX players'),

  async execute(interaction) {
    const rulesId = process.env.RULES_CHANNEL_ID?.trim() || '1514344631230533692';
    const helpId =
      process.env.HELP_CHANNEL_ID?.trim() ||
      process.env.TICKET_PANEL_CHANNEL_ID?.trim() ||
      '1450236356357001458';

    const embed = createBaseEmbed({
      title: `Welcome to ${BRAND.name}`,
      description: [
        'Get set up in under a minute.',
        '',
        '**1) Join the server**',
        '`play.theapex.gg`',
        '',
        '**2) Link your account**',
        '`/verify start <ign>`',
        '',
        '**3) Read the rules**',
        `<#${rulesId}> · [theapex.gg/rules](${BRAND.rulesUrl})`,
        '',
        '**4) Need help**',
        `<#${helpId}> — appeals, reports, bugs, and more`,
        '',
        '**5) Share ideas**',
        '`/suggest` for public suggestions'
      ].join('\n')
    });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
