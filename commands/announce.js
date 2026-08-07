const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { createBaseEmbed, responseContent } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Post a branded server announcement')
    .addStringOption(option =>
      option.setName('template')
        .setDescription('Announcement type')
        .setRequired(true)
        .addChoices(
          { name: 'Event', value: 'event' },
          { name: 'Update', value: 'update' },
          { name: 'Maintenance', value: 'maintenance' },
          { name: 'Alert', value: 'alert' }
        )
    )
    .addStringOption(option =>
      option.setName('title')
        .setDescription('Announcement title')
        .setRequired(true)
        .setMaxLength(120)
    )
    .addStringOption(option =>
      option.setName('details')
        .setDescription('Main details (supports line breaks)')
        .setRequired(true)
        .setMaxLength(1800)
    )
    .addChannelOption(option =>
      option.setName('channel')
        .setDescription('Target announcement channel')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    try {
      const template = interaction.options.getString('template', true);
      const title = interaction.options.getString('title', true);
      const details = interaction.options.getString('details', true);
      const targetChannel = interaction.options.getChannel('channel');

      if (!targetChannel?.isTextBased()) {
        return interaction.editReply(responseContent('❌', 'Invalid text channel.'));
      }

      const message = await targetChannel.send({
        embeds: [createAnnouncementEmbed({ template, title, details, author: interaction.user.tag })]
      });

      await interaction.editReply(responseContent('✅', `Posted in ${targetChannel}. [${message.id}]`));
    } catch (error) {
      console.error('Announce error:', error);
      await interaction.editReply(responseContent('❌', 'Failed to post the announcement.'));
    }
  }
};

function createAnnouncementEmbed({ template, title, details, author }) {
  const templateHeaders = {
    event: 'Event Notice',
    update: 'Server Update',
    maintenance: 'Maintenance Window',
    alert: 'Important Alert'
  };

  return createBaseEmbed({
    type: template === 'alert' ? 'warning' : 'info',
    title: `${templateHeaders[template]} • ${title}`,
    description: details
  }).addFields({
    name: 'Next Step',
    value: 'React or reply in your designated channel if you need help from staff.',
    inline: false
  }).setAuthor({ name: `Posted by ${author}` });
}
