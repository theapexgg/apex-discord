const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder
} = require('discord.js');
const { createBaseEmbed } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('changelog')
    .setDescription('Post a new changelog via a popup modal')
    .addChannelOption((opt) =>
      opt
        .setName('channel')
        .setDescription('Where should this be posted?')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const targetChannel = interaction.options.getChannel('channel');

    const modal = new ModalBuilder()
      .setCustomId(`changelog_modal-${interaction.id}`)
      .setTitle('New Changelog Post');

    const titleInput = new TextInputBuilder()
      .setCustomId('changelog_title')
      .setLabel('Update Title')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('E.g., Weekly Patch / Map Update / Hotfix')
      .setMaxLength(256)
      .setRequired(true);

    const bodyInput = new TextInputBuilder()
      .setCustomId('changelog_body')
      .setLabel('Changelog Details')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('• Buffed Outpost loot...\n• Fixed head selling...')
      .setMaxLength(3000)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(titleInput),
      new ActionRowBuilder().addComponents(bodyInput)
    );

    await interaction.showModal(modal);

    const filter = (i) => i.customId === `changelog_modal-${interaction.id}`;

    try {
      const submitted = await interaction.awaitModalSubmit({ time: 600000, filter });
      const title = submitted.fields.getTextInputValue('changelog_title');
      const body = submitted.fields.getTextInputValue('changelog_body');

      const embed = createBaseEmbed({
        type: 'apex',
        title,
        description: body
      });

      const message = await targetChannel.send({ embeds: [embed] });

      await submitted.reply({
        content: `✅ Changelog posted in ${targetChannel}\n[View message](${message.url})`,
        ephemeral: true
      });
    } catch (err) {
      if (err.code === 'InteractionCollectorError') {
        console.log('Changelog modal timed out.');
      } else {
        console.error(err);
        if (!interaction.replied && !interaction.deferred) {
          await interaction
            .followUp({ content: '❌ Something went wrong posting the changelog.', ephemeral: true })
            .catch(() => {});
        }
      }
    }
  }
};
