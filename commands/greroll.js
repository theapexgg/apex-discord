const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { handleReroll } = require('../handlers/giveawayHandler');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reroll')
    .setDescription('Reroll a giveaway winner')
    .addStringOption(opt => opt.setName('message_id').setDescription('Giveaway message ID').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const messageId = interaction.options.getString('message_id');
    const channel = await interaction.guild.channels.fetch(process.env.GIVEAWAY_CHANNEL_ID).catch(() => null);

    if (!channel) return interaction.reply({ content: '❌ Giveaway channel not found', ephemeral: true });

    const message = await channel.messages.fetch(messageId).catch(() => null);
    if (!message) return interaction.reply({ content: '❌ Message not found', ephemeral: true });

    await handleReroll({ ...interaction, message });
  }
};
