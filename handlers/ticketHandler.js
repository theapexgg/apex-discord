const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionFlagsBits
} = require('discord.js');
const {
  readDb,
  writeDb,
  getActiveTicketsByUser,
  getTicketByChannel,
  MAX_TICKETS_PER_USER
} = require('../utils/ticketsDb');
const { BRAND, responseContent } = require('../utils/ui');

const STAFF_ROLE_ID = process.env.TICKET_STAFF_ROLE_ID;
const CATEGORY_ID = process.env.TICKET_CATEGORY_ID;
const LOG_CHANNEL_ID = process.env.TICKET_LOG_CHANNEL_ID;

const CATEGORY_NAMES = {
  normal: '🎫 Normal Ticket',
  appeal: '⚖️ Appeal',
  bug_report: '🐞 Bug Report',
  feature_request: '💡 Feature Request'
};

async function log(guild, msg) {
  if (!LOG_CHANNEL_ID) return;
  const ch = await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
  if (ch) ch.send(msg).catch(() => {});
}

function openControls() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_in_progress').setLabel('Mark In Progress').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('ticket_waiting_player').setLabel('Awaiting Player').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('ticket_resolve').setLabel('Resolve').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('ticket_close').setLabel('Close').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('ticket_delete').setLabel('Delete').setStyle(ButtonStyle.Danger)
  );
}

function closedControls() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_reopen').setLabel('Reopen').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('ticket_delete').setLabel('Delete').setStyle(ButtonStyle.Danger)
  );
}

async function isStaff(guild, memberId) {
  const m = await guild.members.fetch(memberId);
  return m.roles.cache.has(STAFF_ROLE_ID) || m.permissions.has(PermissionFlagsBits.Administrator);
}

async function requireStaff(interaction, guild, userId) {
  if (await isStaff(guild, userId)) return true;
  await interaction.followUp({ content: responseContent('❌', 'Staff only action.'), ephemeral: true }).catch(async () => {
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: responseContent('❌', 'Staff only action.'), ephemeral: true });
    }
  });
  return false;
}

function setStatus(ticket, nextStatus) {
  ticket.status = nextStatus;
  ticket.updatedAt = Date.now();
  if (nextStatus === 'resolved') ticket.resolvedAt = Date.now();
}

module.exports = {
  async handleCategorySelect(interaction, client) {
    const { guild, user, values } = interaction;
    const category = values[0];
    const db = readDb();

    await interaction.deferReply({ ephemeral: true });

    const activeTickets = getActiveTicketsByUser(db, user.id);
    if (activeTickets.length >= MAX_TICKETS_PER_USER) {
      const list = activeTickets.map((t) => `<#${t.channelId}>`).join(', ');
      return interaction.editReply({
        content: responseContent(
          '❌',
          `You already have **${MAX_TICKETS_PER_USER}** open tickets (${list}). Close or delete one before opening another.`
        )
      });
    }

    const safeName = user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'user';
    const suffix = activeTickets.length > 0 ? `-${activeTickets.length + 1}` : '';
    const channelName = `${category}-${safeName}-${user.id.slice(-4)}${suffix}`.slice(0, 100);

    const created = await guild.channels.create({
      name: channelName,
      parent: CATEGORY_ID,
      topic: `${category}:${user.id}`,
      permissionOverwrites: [
        { id: guild.id, deny: ['ViewChannel'] },
        { id: user.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'AttachFiles', 'EmbedLinks'] },
        { id: STAFF_ROLE_ID, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageMessages'] }
      ]
    });

    db[created.id] = {
      channelId: created.id,
      openerId: user.id,
      category: category,
      status: 'open',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      closedAt: null,
      resolvedAt: null,
      reopenedAt: null
    };
    writeDb(db);

    const embed = new EmbedBuilder()
      .setColor(BRAND.colors.apex)
      .setTitle(`${CATEGORY_NAMES[category]} - Ticket Created`)
      .setDescription([
        `Hello <@${user.id}>!`,
        '',
        category === 'appeal' ? '**Include:** Your IGN, what you were punished for, when it happened, and why it should be overturned.' :
        category === 'bug_report' ? '**Include:** What happened, expected result, and steps to reproduce.' :
        category === 'feature_request' ? '**Include:** What you want added/changed and why it helps the server.' :
        '**Describe your issue** (include your IGN) and staff will respond shortly.',
        '',
        '**Staff workflow:** mark in progress, await player, resolve, then close/delete.'
      ].join('\n'))
      .setFooter({ text: 'The APEX • Season 1' })
      .setTimestamp();

    await created.send({
      content: `<@${user.id}> <@&${STAFF_ROLE_ID}>`,
      embeds: [embed],
      components: [openControls()]
    });

    await log(guild, `✅ **${CATEGORY_NAMES[category]}** opened by <@${user.id}> → <#${created.id}>`);
    return interaction.editReply({ content: responseContent('✅', `Ticket created: <#${created.id}>`) });
  },

  async handleButtons(interaction, client) {
    const { guild, user, customId, channel } = interaction;
    const db = readDb();
    const t = getTicketByChannel(db, channel?.id);

    if (!t) return interaction.reply({ content: responseContent('❌', 'Not a ticket channel.'), ephemeral: true });

    if (customId === 'ticket_in_progress') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      setStatus(t, 'in_progress');
      writeDb(db);
      await channel.send(responseContent('🛠️', `Marked as **in progress** by <@${user.id}>.`));
      await log(guild, `🛠️ Ticket in progress by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_waiting_player') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      setStatus(t, 'awaiting_player');
      writeDb(db);
      await channel.send(responseContent('⏳', `Marked as **awaiting player response** by <@${user.id}>.`));
      await log(guild, `⏳ Ticket awaiting player by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_resolve') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      setStatus(t, 'resolved');
      writeDb(db);
      await channel.send(responseContent('✅', `Marked as **resolved** by <@${user.id}>. Close when confirmed.`));
      await log(guild, `✅ Ticket resolved by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_close') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      await channel.permissionOverwrites.edit(t.openerId, { SendMessages: false });
      setStatus(t, 'closed');
      t.closedAt = Date.now();
      writeDb(db);
      await interaction.message.edit({ components: [closedControls()] }).catch(() => {});
      await channel.send(responseContent('🔒', 'Ticket closed by staff.'));
      await log(guild, `🔒 Ticket closed by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_reopen') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      await channel.permissionOverwrites.edit(t.openerId, { SendMessages: true });
      setStatus(t, 'open');
      t.reopenedAt = Date.now();
      writeDb(db);
      await interaction.message.edit({ components: [openControls()] }).catch(() => {});
      await channel.send(responseContent('🔓', 'Ticket reopened.'));
      await log(guild, `🔓 Ticket reopened by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_delete') {
      await interaction.deferReply({ ephemeral: true });
      if (!(await isStaff(guild, user.id))) return interaction.editReply({ content: responseContent('❌', 'Staff only action.') });
      t.status = 'deleted';
      t.deletedAt = Date.now();
      writeDb(db);
      await log(guild, `🗑️ Ticket deleted by <@${user.id}>: <#${channel.id}>`);
      await interaction.editReply({ content: responseContent('🗑️', 'Deleting in 3s...') });
      setTimeout(() => channel.delete('Ticket deleted').catch(() => {}), 3000);
    }
  }
};
