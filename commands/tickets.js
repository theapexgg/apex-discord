const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType
} = require('discord.js');
const { createBaseEmbed, responseContent } = require('../utils/ui');
const { buildTicketCategoryRow, buildSupportCenterEmbed } = require('../utils/ticketPanel');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tickets')
    .setDescription('Post the ticket panel')
    .addChannelOption((opt) =>
      opt
        .setName('channel')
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

    await target.send({
      embeds: [buildSupportCenterEmbed()],
      components: [buildTicketCategoryRow()]
    });
    await interaction.editReply(responseContent('✅', `Ticket panel posted in ${target}`));
  }
};
