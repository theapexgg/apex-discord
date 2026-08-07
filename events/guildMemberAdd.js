const { Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { createBaseEmbed } = require('../utils/ui');
const { ensureMemberRole } = require('../utils/memberRole');

const INVITES_FILE = path.join(__dirname, '../data/invites.json');

function readInviteDb() {
  if (!fs.existsSync(INVITES_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(INVITES_FILE, 'utf8')); } catch { return {}; }
}

function writeInviteDb(db) {
  fs.mkdirSync(path.dirname(INVITES_FILE), { recursive: true });
  fs.writeFileSync(INVITES_FILE, JSON.stringify(db, null, 2));
}

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {
    // ── Auto Member role (skipped while Membership Screening is pending) ───
    await ensureMemberRole(member);

    // ── Invite attribution ───────────────────────────────────────────────────
    try {
      const newInvites = await member.guild.invites.fetch();
      const oldCache = client.inviteCache?.get(member.guild.id);

      if (oldCache) {
        const used = newInvites.find(inv => (inv.uses ?? 0) > (oldCache.get(inv.code) ?? 0));
        if (used?.inviterId) {
          const db = readInviteDb();
          if (!db[used.inviterId]) db[used.inviterId] = { total: 0, bonus: 0 };
          db[used.inviterId].total++;
          writeInviteDb(db);
        }
      }

      // Refresh cache to current state
      const updated = new Collection();
      newInvites.forEach(inv => updated.set(inv.code, inv.uses ?? 0));
      client.inviteCache?.set(member.guild.id, updated);
    } catch {
      // Requires Manage Guild permission — silently skip if missing
    }

    // ── Welcome message ──────────────────────────────────────────────────────
    const welcomeChannelId = process.env.WELCOME_CHANNEL_ID;
    if (!welcomeChannelId) return;

    const channel = await member.guild.channels.fetch(welcomeChannelId).catch(() => null);
    if (!channel) return;

    const description = [
      `<@${member.id}> joined the network.`,
      '',
      '**Quick Start**',
      '1. Connect with `play.theapex.gg`',
      '2. Run `/verify start <ign>` to link your Minecraft account',
      '3. Use `/onboarding` for setup steps',
      '4. Use `/tickets` if you need staff support'
    ].join('\n');

    const embed = createBaseEmbed({
      title: 'Welcome to APEX KitPvP',
      description
    })
      .setThumbnail(member.user.displayAvatarURL({ size: 128 }))
      .setAuthor({ name: member.user.tag, iconURL: member.user.displayAvatarURL({ size: 128 }) });

    await channel.send({ content: `<@${member.id}>`, embeds: [embed] });
  }
};
