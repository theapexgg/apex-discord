const { Collection, REST, Routes } = require('discord.js');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`[ready] ${client.user.tag} online`);

    // ── Invite cache ────────────────────────────────────────────────────────
    client.inviteCache = new Collection();
    for (const guild of client.guilds.cache.values()) {
      try {
        const invites = await guild.invites.fetch();
        const codes = new Collection();
        invites.forEach(inv => codes.set(inv.code, inv.uses ?? 0));
        client.inviteCache.set(guild.id, codes);
      } catch {
        console.warn(`[ready] No invite permissions in ${guild.name} — invite tracking disabled`);
      }
    }

    // ── Slash command registration ───────────────────────────────────────────
    // Set REGISTER_COMMANDS=true to push commands (e.g. on first deploy or
    // after adding/renaming commands). Leave unset on normal restarts.
    if (process.env.REGISTER_COMMANDS === 'true') {
      const commands = client.commands.map(c => c.data.toJSON());
      const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
      const guildId = process.env.GUILD_ID;
      try {
        if (guildId) {
          await rest.put(Routes.applicationGuildCommands(client.user.id, guildId), { body: commands });
          console.log(`[ready] Registered ${commands.length} guild commands`);
        } else {
          await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
          console.log(`[ready] Registered ${commands.length} global commands`);
        }
      } catch (err) {
        console.error('[ready] Command registration failed:', err.message);
      }
    }

    // ── Presence ────────────────────────────────────────────────────────────
    // setPresence is sync in discord.js v14+ (no Promise)
    client.user.setPresence({
      activities: [{ name: 'play.theapex.gg', type: 5 }],
      status: 'online'
    });

    // ── Giveaway recovery ────────────────────────────────────────────────────
    try {
      const { readGiveawayDb, getAllActiveGiveaways } = require('../utils/giveawayDb');
      const { endGiveaway } = require('../handlers/giveawayHandler');
      const db = readGiveawayDb();
      const active = getAllActiveGiveaways(db);
      let count = 0;
      for (const g of active) {
        // Prefer stored guildId; fall back to first guild for legacy records
        const guild = g.guildId
          ? client.guilds.cache.get(g.guildId)
          : client.guilds.cache.first();
        if (!guild) continue;
        const remaining = g.endsAt - Date.now();
        remaining > 0
          ? setTimeout(() => endGiveaway(guild, g.messageId), remaining)
          : endGiveaway(guild, g.messageId);
        count++;
      }
      if (count > 0) console.log(`[ready] Recovered ${count} active giveaway(s)`);
    } catch (err) {
      console.error('[ready] Giveaway recovery failed:', err.message);
    }
  }
};
