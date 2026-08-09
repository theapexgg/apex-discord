const { handleButtons } = require('../handlers/ticketHandler');
const { handleEntry } = require('../handlers/giveawayHandler');
const {
  handleSuggestModal,
  handleSuggestButton
} = require('../handlers/suggestionHandler');
const { handleVerifyButton } = require('../handlers/verifyHandler');
const { responseContent } = require('../utils/ui');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error('Command error:', error);
        const reply = { content: responseContent('❌', 'That command failed. Please try again.'), ephemeral: true };
        if (interaction.deferred) await interaction.editReply(reply);
        else if (interaction.replied) await interaction.followUp(reply).catch(() => {});
        else await interaction.reply(reply).catch(() => {});
      }
    }

    if (interaction.isModalSubmit()) {
      if (interaction.customId === 'suggest_modal') {
        await handleSuggestModal(interaction);
      }
    }

    if (interaction.isButton()) {
      if (interaction.customId.startsWith('ticket_')) {
        await handleButtons(interaction, client);
      } else if (interaction.customId === 'suggest_open') {
        await handleSuggestButton(interaction);
      } else if (interaction.customId === 'giveaway_enter') {
        await handleEntry(interaction);
      } else if (
        interaction.customId.startsWith('verify_approve:') ||
        interaction.customId.startsWith('verify_deny:')
      ) {
        await handleVerifyButton(interaction);
      }
    }

    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'ticket_category') {
        const { handleCategorySelect } = require('../handlers/ticketHandler');
        await handleCategorySelect(interaction, client);
      }
    }
  }
};
