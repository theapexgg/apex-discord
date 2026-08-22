const {
  ActionRowBuilder,
  AttachmentBuilder,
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
const { BRAND, brandFooter, responseContent } = require('../utils/ui');
const { buildTicketCategoryRow } = require('../utils/ticketPanel');

const STAFF_ROLE_ID = process.env.TICKET_STAFF_ROLE_ID;
const CATEGORY_ID = process.env.TICKET_CATEGORY_ID;
const LOG_CHANNEL_ID = process.env.TICKET_LOG_CHANNEL_ID;

const PLAYER_PERMS = {
  ViewChannel: true,
  SendMessages: true,
  ReadMessageHistory: true,
  AttachFiles: true,
  EmbedLinks: true
};

const CATEGORY_NAMES = {
  normal: 'Normal Support',
  appeal: 'Appeal',
  bug_report: 'Bug Report',
  feature_request: 'Feature Request'
};

const CATEGORY_EMOJI = {
  normal: '🎫',
  appeal: '⚖️',
  bug_report: '🐞',
  feature_request: '💡'
};

const STATUS_LABEL = {
  open: 'Open',
  in_progress: 'In Progress',
  awaiting_player: 'Awaiting Player',
  resolved: 'Resolved',
  closed: 'Closed',
  deleted: 'Deleted'
};

const STATUS_COLOR = {
  open: BRAND.colors.apex,
  in_progress: BRAND.colors.info,
  awaiting_player: BRAND.colors.warning,
  resolved: BRAND.colors.success,
  closed: BRAND.colors.muted,
  deleted: BRAND.colors.error
};

async function log(guild, msg, files) {
  if (!LOG_CHANNEL_ID) return;
  const ch = await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
  if (!ch) return;
  await ch.send({ content: msg, files: files || undefined }).catch(() => {});
}

function addedUsersOf(ticket) {
  return Array.isArray(ticket.addedUsers) ? ticket.addedUsers : [];
}

function openControls() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_in_progress').setLabel('In Progress').setStyle(ButtonStyle.Primary),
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

function buildTicketEmbed(ticket, openerId) {
  const cat = ticket.category;
  const emoji = CATEGORY_EMOJI[cat] || '🎫';
  const status = ticket.status || 'open';
  const include =
    cat === 'appeal'
      ? 'Include your **IGN**, the punishment, when it happened, and why it should be overturned.'
      : cat === 'bug_report'
        ? 'Include what happened, what you expected, and steps to reproduce.'
        : cat === 'feature_request'
          ? 'Describe what you want added or changed, and why it helps the server.'
          : 'Describe your issue clearly and include your **IGN**.';

  const extras = addedUsersOf(ticket);
  const participants = [`<@${openerId}>`, ...extras.map((id) => `<@${id}>`)].join(', ');

  const embed = new EmbedBuilder()
    .setColor(STATUS_COLOR[status] ?? BRAND.colors.apex)
    .setTitle(`${emoji} ${CATEGORY_NAMES[cat] || 'Ticket'}`)
    .setDescription(
      [
        `Hey <@${openerId}> — thanks for reaching out.`,
        '',
        include,
        '',
        'Staff will take it from here. You\'ll get updates in this channel.',
        '',
        'Manage this ticket with `/ticket add`, `/ticket remove`, `/ticket rename`.'
      ].join('\n')
    )
    .addFields(
      { name: 'Status', value: `**${STATUS_LABEL[status] || status}**`, inline: true },
      { name: 'Category', value: CATEGORY_NAMES[cat] || cat, inline: true },
      {
        name: 'Opened',
        value: `<t:${Math.floor((ticket.createdAt || Date.now()) / 1000)}:R>`,
        inline: true
      },
      { name: 'Participants', value: participants.slice(0, 1024), inline: false }
    )
    .setFooter(brandFooter())
    .setTimestamp();

  if (ticket.claimedBy) {
    embed.addFields({ name: 'Claimed by', value: `<@${ticket.claimedBy}>`, inline: true });
  }

  return embed;
}

async function isStaff(guild, memberId) {
  const m = await guild.members.fetch(memberId);
  return m.roles.cache.has(STAFF_ROLE_ID) || m.permissions.has(PermissionFlagsBits.Administrator);
}

function canManageTicket(ticket, userId, staff) {
  return staff || ticket.openerId === userId || addedUsersOf(ticket).includes(userId);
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

async function refreshControlById(channel, ticket) {
  if (!ticket.controlMessageId) return;
  const msg = await channel.messages.fetch(ticket.controlMessageId).catch(() => null);
  if (!msg) return;
  const closed = ticket.status === 'closed';
  await msg
    .edit({
      embeds: [buildTicketEmbed(ticket, ticket.openerId)],
      components: [closed ? closedControls() : openControls()]
    })
    .catch(() => {});
}

async function refreshControlMessage(interaction, ticket) {
  await refreshControlById(interaction.channel, ticket);
}

async function resetPanelSelect(interaction) {
  try {
    if (!interaction.message?.editable) return;
    await interaction.message.edit({
      embeds: interaction.message.embeds,
      components: [buildTicketCategoryRow()]
    });
  } catch {
    // Panel may be missing Manage Messages / already deleted — ignore
  }
}

async function setParticipantSend(channel, userId, allowed) {
  await channel.permissionOverwrites.edit(userId, { SendMessages: allowed }).catch(() => {});
}

async function lockParticipants(channel, ticket) {
  await setParticipantSend(channel, ticket.openerId, false);
  for (const id of addedUsersOf(ticket)) {
    await setParticipantSend(channel, id, false);
  }
}

async function unlockParticipants(channel, ticket) {
  await setParticipantSend(channel, ticket.openerId, true);
  for (const id of addedUsersOf(ticket)) {
    await setParticipantSend(channel, id, true);
  }
}

async function collectMessages(channel) {
  const collected = [];
  let before;
  for (let i = 0; i < 20; i++) {
    const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
    if (batch.size === 0) break;
    collected.push(...batch.values());
    before = batch.last().id;
    if (batch.size < 100) break;
  }
  collected.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
  return collected;
}

function formatTranscript(messages, ticket, channel) {
  const lines = [
    'THE APEX — Ticket transcript',
    `Channel: #${channel.name} (${channel.id})`,
    `Opener: ${ticket.openerId}`,
    `Category: ${CATEGORY_NAMES[ticket.category] || ticket.category}`,
    `Status: ${ticket.status}`,
    `Participants: ${[ticket.openerId, ...addedUsersOf(ticket)].join(', ')}`,
    '---'
  ];
  for (const m of messages) {
    const time = m.createdAt.toISOString().replace('T', ' ').slice(0, 19);
    const attach = m.attachments.size
      ? ` ${[...m.attachments.values()].map((a) => a.url).join(' ')}`
      : '';
    const text = (m.content || '').replace(/\r?\n/g, ' ');
    lines.push(`[${time}] ${m.author.tag}: ${text}${attach}`);
  }
  return `${lines.join('\n')}\n`;
}

async function buildTranscriptAttachment(channel, ticket) {
  const messages = await collectMessages(channel);
  const text = formatTranscript(messages, ticket, channel);
  return new AttachmentBuilder(Buffer.from(text, 'utf8'), {
    name: `ticket-${channel.id}.txt`
  });
}

function loadTicketFromChannel(channelId) {
  const db = readDb();
  const ticket = getTicketByChannel(db, channelId);
  return { db, ticket };
}

async function addParticipant(guild, channel, ticket, db, targetUser, actorId) {
  if (targetUser.bot) return { error: 'Cannot add a bot.' };
  if (targetUser.id === ticket.openerId) return { error: 'That player already owns this ticket.' };
  if (addedUsersOf(ticket).includes(targetUser.id)) {
    return { error: 'That player is already in this ticket.' };
  }

  const member = await guild.members.fetch(targetUser.id).catch(() => null);
  if (!member) return { error: 'That user is not in this server.' };

  await channel.permissionOverwrites.edit(targetUser.id, PLAYER_PERMS);
  ticket.addedUsers = [...addedUsersOf(ticket), targetUser.id];
  ticket.updatedAt = Date.now();
  writeDb(db);
  await refreshControlById(channel, ticket);
  await channel.send(
    responseContent('➕', `<@${targetUser.id}> was added to the ticket by <@${actorId}>.`)
  );
  await log(guild, `➕ <@${targetUser.id}> added to <#${channel.id}> by <@${actorId}>`);
  return { ok: true };
}

async function removeParticipant(guild, channel, ticket, db, targetUser, actorId) {
  if (targetUser.id === ticket.openerId) {
    return { error: 'Cannot remove the ticket opener.' };
  }

  const member = await guild.members.fetch(targetUser.id).catch(() => null);
  if (member && STAFF_ROLE_ID && member.roles.cache.has(STAFF_ROLE_ID)) {
    return { error: 'Cannot remove staff — they see tickets via the staff role.' };
  }

  await channel.permissionOverwrites.delete(targetUser.id).catch(() => {});
  ticket.addedUsers = addedUsersOf(ticket).filter((id) => id !== targetUser.id);
  ticket.updatedAt = Date.now();
  writeDb(db);
  await refreshControlById(channel, ticket);
  await channel.send(
    responseContent('➖', `<@${targetUser.id}> was removed from the ticket by <@${actorId}>.`)
  );
  await log(guild, `➖ <@${targetUser.id}> removed from <#${channel.id}> by <@${actorId}>`);
  return { ok: true };
}

function sanitizeChannelName(name) {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  return cleaned || 'ticket';
}

async function renameTicket(guild, channel, ticket, db, rawName, actorId) {
  const next = sanitizeChannelName(rawName);
  await channel.setName(next, `Renamed by ${actorId}`);
  ticket.updatedAt = Date.now();
  writeDb(db);
  await channel.send(responseContent('✏️', `Ticket renamed to **#${next}** by <@${actorId}>.`));
  await log(guild, `✏️ <#${channel.id}> renamed to \`#${next}\` by <@${actorId}>`);
  return { ok: true, name: next };
}

async function claimTicket(guild, channel, ticket, db, actorId) {
  setStatus(ticket, 'in_progress');
  ticket.claimedBy = actorId;
  writeDb(db);
  await refreshControlById(channel, ticket);
  await channel.send(
    responseContent('🛠️', `<@${ticket.openerId}> — staff is **working on this** (<@${actorId}>).`)
  );
  await log(guild, `🛠️ Ticket claimed by <@${actorId}>: <#${channel.id}>`);
  return { ok: true };
}

async function closeTicketChannel(guild, channel, ticket, db, actorId, reason) {
  await lockParticipants(channel, ticket);
  setStatus(ticket, 'closed');
  ticket.closedAt = Date.now();
  ticket.closedBy = actorId;
  ticket.closeReason = reason || null;
  writeDb(db);
  await refreshControlById(channel, ticket);

  const reasonLine = reason ? `\nReason: ${reason}` : '';
  await channel.send(
    responseContent(
      '🔒',
      `Ticket **closed**.${reasonLine}\nUse Reopen if needed, or Delete to remove the channel.`
    )
  );

  let file;
  try {
    file = await buildTranscriptAttachment(channel, ticket);
  } catch (err) {
    console.error('[tickets] transcript failed:', err);
  }
  await log(
    guild,
    `🔒 Ticket closed by <@${actorId}>: <#${channel.id}>${reason ? ` — ${reason}` : ''}`,
    file ? [file] : undefined
  );
  return { ok: true };
}

async function reopenTicketChannel(guild, channel, ticket, db, actorId) {
  await unlockParticipants(channel, ticket);
  setStatus(ticket, 'open');
  ticket.reopenedAt = Date.now();
  writeDb(db);
  await refreshControlById(channel, ticket);
  await channel.send(responseContent('🔓', `<@${ticket.openerId}> — ticket **reopened**.`));
  await log(guild, `🔓 Ticket reopened by <@${actorId}>: <#${channel.id}>`);
  return { ok: true };
}

function ticketInfoLines(ticket, channel) {
  const extras = addedUsersOf(ticket);
  return [
    `**Channel:** ${channel}`,
    `**Opener:** <@${ticket.openerId}>`,
    `**Category:** ${CATEGORY_NAMES[ticket.category] || ticket.category}`,
    `**Status:** ${STATUS_LABEL[ticket.status] || ticket.status}`,
    ticket.claimedBy ? `**Claimed by:** <@${ticket.claimedBy}>` : null,
    `**Added:** ${extras.length ? extras.map((id) => `<@${id}>`).join(', ') : 'none'}`,
    `**Opened:** <t:${Math.floor((ticket.createdAt || Date.now()) / 1000)}:F>`,
    ticket.closeReason ? `**Close reason:** ${ticket.closeReason}` : null
  ]
    .filter(Boolean)
    .join('\n');
}

module.exports = {
  isStaff,
  canManageTicket,
  loadTicketFromChannel,
  addParticipant,
  removeParticipant,
  renameTicket,
  claimTicket,
  closeTicketChannel,
  reopenTicketChannel,
  buildTranscriptAttachment,
  ticketInfoLines,
  CATEGORY_NAMES,
  STATUS_LABEL,

  async handleCategorySelect(interaction, client) {
    const { guild, user, values } = interaction;
    const category = values[0];
    const db = readDb();

    await interaction.deferReply({ ephemeral: true });

    const activeTickets = getActiveTicketsByUser(db, user.id);
    if (activeTickets.length >= MAX_TICKETS_PER_USER) {
      await resetPanelSelect(interaction);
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

    let created;
    try {
      created = await guild.channels.create({
        name: channelName,
        parent: CATEGORY_ID,
        topic: `${category}:${user.id}`,
        permissionOverwrites: [
          { id: guild.id, deny: ['ViewChannel'] },
          { id: user.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'AttachFiles', 'EmbedLinks'] },
          { id: STAFF_ROLE_ID, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageMessages'] }
        ]
      });
    } catch (err) {
      console.error('[tickets] channel create failed:', err);
      await resetPanelSelect(interaction);
      return interaction.editReply({
        content: responseContent('❌', 'Could not create the ticket channel. Staff have been notified.')
      });
    }

    const ticket = {
      channelId: created.id,
      openerId: user.id,
      category,
      status: 'open',
      addedUsers: [],
      claimedBy: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      closedAt: null,
      resolvedAt: null,
      reopenedAt: null,
      controlMessageId: null
    };
    db[created.id] = ticket;
    writeDb(db);

    const msg = await created.send({
      content: `<@${user.id}> <@&${STAFF_ROLE_ID}>`,
      embeds: [buildTicketEmbed(ticket, user.id)],
      components: [openControls()]
    });

    ticket.controlMessageId = msg.id;
    writeDb(db);

    await resetPanelSelect(interaction);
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
      await claimTicket(guild, channel, t, db, user.id);
    }

    if (customId === 'ticket_waiting_player') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      setStatus(t, 'awaiting_player');
      writeDb(db);
      await refreshControlMessage(interaction, t);
      await channel.send(responseContent('⏳', `<@${t.openerId}> — we need a **reply from you** to continue.`));
      await log(guild, `⏳ Ticket awaiting player by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_resolve') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      setStatus(t, 'resolved');
      writeDb(db);
      await refreshControlMessage(interaction, t);
      await channel.send(responseContent('✅', `<@${t.openerId}> — marked **resolved**. Staff will close when you're good.`));
      await log(guild, `✅ Ticket resolved by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_close') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      await closeTicketChannel(guild, channel, t, db, user.id);
    }

    if (customId === 'ticket_reopen') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      await reopenTicketChannel(guild, channel, t, db, user.id);
    }

    if (customId === 'ticket_delete') {
      await interaction.deferReply({ ephemeral: true });
      if (!(await isStaff(guild, user.id))) {
        return interaction.editReply({ content: responseContent('❌', 'Staff only action.') });
      }

      let file;
      try {
        file = await buildTranscriptAttachment(channel, t);
      } catch (err) {
        console.error('[tickets] transcript failed:', err);
      }

      t.status = 'deleted';
      t.deletedAt = Date.now();
      writeDb(db);
      await log(
        guild,
        `🗑️ Ticket deleted by <@${user.id}>: #${channel.name} (${channel.id})`,
        file ? [file] : undefined
      );
      await interaction.editReply({ content: responseContent('🗑️', 'Deleting in 3s...') });
      setTimeout(() => channel.delete('Ticket deleted').catch(() => {}), 3000);
    }
  }
};
