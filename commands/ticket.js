const { SlashCommandBuilder } = require('discord.js');
const { responseContent } = require('../utils/ui');
const {
  isStaff,
  canManageTicket,
  loadTicketFromChannel,
  addParticipant,
  removeParticipant,
  renameTicket,
  claimTicket,
  closeTicketChannel,
  buildTranscriptAttachment,
  ticketInfoLines
} = require('../handlers/ticketHandler');

function notTicketReply() {
  return responseContent('❌', 'Run this inside a ticket channel.');
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Manage the current support ticket')
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a member to this ticket')
        .addUserOption((opt) =>
          opt.setName('user').setDescription('Member to add').setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a member from this ticket')
        .addUserOption((opt) =>
          opt.setName('user').setDescription('Member to remove').setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('rename')
        .setDescription('Rename this ticket channel (staff)')
        .addStringOption((opt) =>
          opt
            .setName('name')
            .setDescription('New channel name')
            .setRequired(true)
            .setMinLength(2)
            .setMaxLength(100)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('close')
        .setDescription('Close this ticket (staff)')
        .addStringOption((opt) =>
          opt
            .setName('reason')
            .setDescription('Optional close reason')
            .setRequired(false)
            .setMaxLength(500)
        )
    )
    .addSubcommand((sub) =>
      sub.setName('claim').setDescription('Claim this ticket (staff)')
    )
    .addSubcommand((sub) =>
      sub.setName('info').setDescription('Show ticket details')
    )
    .addSubcommand((sub) =>
      sub.setName('transcript').setDescription('Save a text transcript (staff)')
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const sub = interaction.options.getSubcommand();
    const { guild, channel, user } = interaction;
    const { db, ticket } = loadTicketFromChannel(channel?.id);

    if (!ticket) {
      return interaction.editReply(notTicketReply());
    }

    const staff = await isStaff(guild, user.id);

    if (sub === 'add' || sub === 'remove') {
      if (ticket.status === 'closed') {
        return interaction.editReply(responseContent('❌', 'Reopen the ticket before adding or removing people.'));
      }
      if (!staff && ticket.openerId !== user.id) {
        return interaction.editReply(
          responseContent('❌', 'Only staff or the ticket opener can add or remove people.')
        );
      }
      const target = interaction.options.getUser('user', true);
      const result =
        sub === 'add'
          ? await addParticipant(guild, channel, ticket, db, target, user.id)
          : await removeParticipant(guild, channel, ticket, db, target, user.id);
      if (result.error) return interaction.editReply(responseContent('❌', result.error));
      return interaction.editReply(
        responseContent('✅', sub === 'add' ? `Added ${target} to the ticket.` : `Removed ${target} from the ticket.`)
      );
    }

    if (sub === 'info') {
      if (!canManageTicket(ticket, user.id, staff)) {
        return interaction.editReply(responseContent('❌', 'You cannot view this ticket.'));
      }
      return interaction.editReply(ticketInfoLines(ticket, channel));
    }

    if (!staff) {
      return interaction.editReply(responseContent('❌', 'Staff only action.'));
    }

    if (sub === 'rename') {
      const name = interaction.options.getString('name', true);
      const result = await renameTicket(guild, channel, ticket, db, name, user.id);
      return interaction.editReply(responseContent('✅', `Renamed to **#${result.name}**.`));
    }

    if (sub === 'close') {
      const reason = interaction.options.getString('reason');
      await closeTicketChannel(guild, channel, ticket, db, user.id, reason);
      return interaction.editReply(responseContent('✅', 'Ticket closed.'));
    }

    if (sub === 'claim') {
      await claimTicket(guild, channel, ticket, db, user.id);
      return interaction.editReply(responseContent('✅', 'You claimed this ticket.'));
    }

    if (sub === 'transcript') {
      const file = await buildTranscriptAttachment(channel, ticket);
      return interaction.editReply({
        content: responseContent('📄', 'Transcript attached.'),
        files: [file]
      });
    }
  }
};
