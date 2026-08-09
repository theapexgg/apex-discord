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
const { BRAND, brandFooter, responseContent } = require('../utils/ui');
const { buildTicketCategoryRow } = require('../utils/ticketPanel');

const STAFF_ROLE_ID = process.env.TICKET_STAFF_ROLE_ID;
const CATEGORY_ID = process.env.TICKET_CATEGORY_ID;
const LOG_CHANNEL_ID = process.env.TICKET_LOG_CHANNEL_ID;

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

async function log(guild, msg) {
  if (!LOG_CHANNEL_ID) return;
  const ch = await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
  if (ch) ch.send(msg).catch(() => {});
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

  return new EmbedBuilder()
    .setColor(STATUS_COLOR[status] ?? BRAND.colors.apex)
    .setTitle(`${emoji} ${CATEGORY_NAMES[cat] || 'Ticket'}`)
    .setDescription(
      [
        `Hey <@${openerId}> — thanks for reaching out.`,
        '',
        include,
        '',
        'Staff will take it from here. You\'ll get updates in this channel.'
      ].join('\n')
    )
    .addFields(
      { name: 'Status', value: `**${STATUS_LABEL[status] || status}**`, inline: true },
      { name: 'Category', value: CATEGORY_NAMES[cat] || cat, inline: true },
      {
        name: 'Opened',
        value: `<t:${Math.floor((ticket.createdAt || Date.now()) / 1000)}:R>`,
        inline: true
      }
    )
    .setFooter(brandFooter())
    .setTimestamp();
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

async function refreshControlMessage(interaction, ticket) {
  const closed = ticket.status === 'closed';
  await interaction.message
    .edit({
      embeds: [buildTicketEmbed(ticket, ticket.openerId)],
      components: [closed ? closedControls() : openControls()]
    })
    .catch(() => {});
}

/** Reset sticky select on the panel so the same category can be chosen again. */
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

module.exports = {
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
      setStatus(t, 'in_progress');
      t.claimedBy = user.id;
      writeDb(db);
      await refreshControlMessage(interaction, t);
      await channel.send(responseContent('🛠️', `<@${t.openerId}> — staff is **working on this** (<@${user.id}>).`));
      await log(guild, `🛠️ Ticket in progress by <@${user.id}>: <#${channel.id}>`);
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
      await channel.send(responseContent('✅', `<@${t.openerId}> — marked **resolved**. Staff will close when you\'re good.`));
      await log(guild, `✅ Ticket resolved by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_close') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      await channel.permissionOverwrites.edit(t.openerId, { SendMessages: false });
      setStatus(t, 'closed');
      t.closedAt = Date.now();
      writeDb(db);
      await refreshControlMessage(interaction, t);
      await channel.send(responseContent('🔒', 'Ticket **closed**. Use Reopen if needed, or Delete to remove the channel.'));
      await log(guild, `🔒 Ticket closed by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_reopen') {
      await interaction.deferUpdate();
      if (!(await requireStaff(interaction, guild, user.id))) return;
      await channel.permissionOverwrites.edit(t.openerId, { SendMessages: true });
      setStatus(t, 'open');
      t.reopenedAt = Date.now();
      writeDb(db);
      await refreshControlMessage(interaction, t);
      await channel.send(responseContent('🔓', `<@${t.openerId}> — ticket **reopened**.`));
      await log(guild, `🔓 Ticket reopened by <@${user.id}>: <#${channel.id}>`);
    }

    if (customId === 'ticket_delete') {
      await interaction.deferReply({ ephemeral: true });
      if (!(await isStaff(guild, user.id))) {
        return interaction.editReply({ content: responseContent('❌', 'Staff only action.') });
      }
      t.status = 'deleted';
      t.deletedAt = Date.now();
      writeDb(db);
      await log(guild, `🗑️ Ticket deleted by <@${user.id}>: <#${channel.id}>`);
      await interaction.editReply({ content: responseContent('🗑️', 'Deleting in 3s...') });
      setTimeout(() => channel.delete('Ticket deleted').catch(() => {}), 3000);
    }
  }
};
