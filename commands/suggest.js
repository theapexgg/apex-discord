const { SlashCommandBuilder, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Submit a server suggestion'),

  async execute(interaction) {
    const modal = new ModalBuilder()
      .setCustomId('suggest_modal')
      .setTitle('Server Suggestion');

    const titleInput = new TextInputBuilder()
      .setCustomId('suggest_title')
      .setLabel('Suggestion Title')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('E.g., Add /duel arena cooldown')
      .setMaxLength(100)
      .setRequired(true);

    const detailInput = new TextInputBuilder()
      .setCustomId('suggest_detail')
      .setLabel('Detailed Description')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('Explain your suggestion clearly...')
      .setMaxLength(1000)
      .setRequired(true);

    const row1 = new ActionRowBuilder().addComponents(titleInput);
    const row2 = new ActionRowBuilder().addComponents(detailInput);
    modal.addComponents(row1, row2);

    await interaction.showModal(modal);
  }
};
