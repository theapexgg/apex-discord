const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ChannelType,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder
} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('changelog')
    .setDescription('Post a new changelog via a popup modal')
    .addChannelOption(opt =>
      opt.setName('channel')
        .setDescription('Where should this be posted?')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    // 1. Get the target channel first
    const targetChannel = interaction.options.getChannel('channel');

    // 2. Create the Modal
    const modal = new ModalBuilder()
      .setCustomId(`changelog_modal-${interaction.id}`) // Unique ID to avoid collisions
      .setTitle('New Changelog Post');

    // 3. Add Input Fields
    const titleInput = new TextInputBuilder()
      .setCustomId('changelog_title')
      .setLabel('Update Title')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('E.g., Season 1.5 Update or Weekly Patch')
      .setMaxLength(256)
      .setRequired(true);

    const bodyInput = new TextInputBuilder()
      .setCustomId('changelog_body')
      .setLabel('Changelog Details')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('• Arsenal Outpost loot heavily buffed...\n• Fixed head selling...')
      .setMaxLength(3000)
      .setRequired(true);

    // Add inputs to rows
    const row1 = new ActionRowBuilder().addComponents(titleInput);
    const row2 = new ActionRowBuilder().addComponents(bodyInput);
    modal.addComponents(row1, row2);

    // 4. Show the Modal
    await interaction.showModal(modal);

    // 5. Wait for the user to submit the modal
    // We use a filter to ensure we only catch THIS user's submission
    const filter = (i) => i.customId === `changelog_modal-${interaction.id}`;

    try {
      const submitted = await interaction.awaitModalSubmit({ time: 600000, filter }); // 10 minute timeout

      // 6. Extract data from the submission
      const title = submitted.fields.getTextInputValue('changelog_title');
      const body = submitted.fields.getTextInputValue('changelog_body');

      // 7. Build the Embed using the inputs
      const embed = new EmbedBuilder()
        .setColor(0xeaaa00) // Archon Gold
        .setTitle(title)
        .setDescription(body)
        .setFooter({ text: 'Server IP • play.theapex.gg' })
        .setTimestamp();

      // 8. Send to the target channel
      const message = await targetChannel.send({ embeds: [embed] });

      // 9. Reply to the modal interaction (Private confirmation)
      await submitted.reply({
        content: `✅ Changelog posted successfully in ${targetChannel} \n[View Message](${message.url})`,
        ephemeral: true
      });

    } catch (err) {
      // Handle timeout (user didn't submit in time) or errors
      if (err.code === 'InteractionCollectorError') {
        // Just fail silently or log if needed, user likely cancelled
        console.log('Changelog modal timed out.');
      } else {
        console.error(err);
        // If the modal was already submitted but failed elsewhere, try to notify
        if (!interaction.replied && !interaction.deferred) {
             await interaction.followUp({ content: '❌ Something went wrong posting the changelog.', ephemeral: true });
        }
      }
    }
  }
};
