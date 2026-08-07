const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { createGiveaway } = require('../handlers/giveawayHandler');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Start a giveaway')
    .addStringOption(opt => opt.setName('prize').setDescription('Prize description').setRequired(true))
    .addIntegerOption(opt => opt.setName('duration').setDescription('Duration in minutes').setRequired(true).setMinValue(1))
    .addIntegerOption(opt => opt.setName('winners').setDescription('Number of winners').setRequired(true).setMinValue(1).setMaxValue(20))
    .addStringOption(opt => opt.setName('requirements').setDescription('Entry requirements (optional)').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const prize = interaction.options.getString('prize');
    const duration = interaction.options.getInteger('duration');
    const winners = interaction.options.getInteger('winners');
    const requirements = interaction.options.getString('requirements') || 'None';

    try {
      await createGiveaway(interaction, prize, duration, winners, requirements);
      await interaction.editReply(`✅ Giveaway started for **${prize}** (${duration}m, ${winners} winner${winners > 1 ? 's' : ''})`);
    } catch (error) {
      console.error('Giveaway creation error:', error);
      await interaction.editReply('❌ Failed to create giveaway.');
    }
  }
};
