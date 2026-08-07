const { SlashCommandBuilder } = require('discord.js');
const { createBaseEmbed } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('onboarding')
    .setDescription('Show quick start guide for APEX players'),

  async execute(interaction) {
    const embed = createBaseEmbed({
      title: 'Welcome to APEX KitPvP',
      description: [
        'Complete these 4 steps to get started in under a minute.',
        '',
        '**1) Join the server**',
        '`play.theapex.gg`',
        '',
        '**2) Read updates**',
        'Follow announcement channels for events and maintenance.',
        '',
        '**3) Get support fast**',
        'Use the ticket panel for support, bugs, and private feature requests.',
        '',
        '**4) Improve the server**',
        'Use `/suggest` to submit quality improvements.'
      ].join('\n')
    }).addFields({
      name: 'Need guidance now?',
      value: 'Run `/help` for command categories and staff tools.',
      inline: false
    });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
