const { SlashCommandBuilder } = require('discord.js');
const { buildSuggestModal } = require('../handlers/suggestionHandler');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Submit a public server suggestion'),

  async execute(interaction) {
    await interaction.showModal(buildSuggestModal());
  }
};
