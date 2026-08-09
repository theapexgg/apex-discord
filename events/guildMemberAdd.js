const { Collection } = require('discord.js');
const { createBaseEmbed, BRAND } = require('../utils/ui');
const { ensureMemberRole } = require('../utils/memberRole');
const { readInviteDb, writeInviteDb, recordJoin } = require('../utils/inviteDb');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {
    await ensureMemberRole(member);

    let inviterMention = null;

    try {
      const newInvites = await member.guild.invites.fetch();
      const oldCache = client.inviteCache?.get(member.guild.id);

      if (oldCache) {
        const used = newInvites.find((inv) => (inv.uses ?? 0) > (oldCache.get(inv.code) ?? 0));
        if (used?.inviterId) {
          const db = readInviteDb();
          recordJoin(db, member.id, used.inviterId, used.code);
          writeInviteDb(db);
          inviterMention = `<@${used.inviterId}>`;
        }
      }

      const updated = new Collection();
      newInvites.forEach((inv) => updated.set(inv.code, inv.uses ?? 0));
      client.inviteCache?.set(member.guild.id, updated);
    } catch {
      // Manage Guild required
    }

    const welcomeChannelId = process.env.WELCOME_CHANNEL_ID;
    if (!welcomeChannelId) return;

    const channel = await member.guild.channels.fetch(welcomeChannelId).catch(() => null);
    if (!channel) return;

    const helpId = process.env.HELP_CHANNEL_ID?.trim() || process.env.TICKET_PANEL_CHANNEL_ID?.trim();
    const rulesId = process.env.RULES_CHANNEL_ID?.trim() || '1514344631230533692';

    const description = [
      `<@${member.id}> joined **${BRAND.name}**.`,
      inviterMention ? `Invited by ${inviterMention}` : null,
      '',
      '**Quick start**',
      '1. Connect — `play.theapex.gg`',
      '2. Link your account — `/verify start <ign>`',
      `3. Read the rules — <#${rulesId}>`,
      helpId ? `4. Need help — <#${helpId}>` : '4. Need help — use the support panel'
    ]
      .filter(Boolean)
      .join('\n');

    const embed = createBaseEmbed({
      title: `Welcome to ${BRAND.name}`,
      description
    })
      .setThumbnail(member.user.displayAvatarURL({ size: 128 }))
      .setAuthor({ name: member.user.tag, iconURL: member.user.displayAvatarURL({ size: 128 }) });

    await channel.send({ content: `<@${member.id}>`, embeds: [embed] });
  }
};
