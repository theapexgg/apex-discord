const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");

const DB_FILE = path.join(__dirname, "..", "data", "invites.json");

function readDb() {
  try {
    if (!fs.existsSync(DB_FILE)) return {};
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return {};
  }
}
function writeDb(db) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("syncinvites")
    .setDescription("ADMIN: Recalculate invite totals from Discord invite uses")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    // 1. Defer immediately to prevent timeout
    await interaction.deferReply({ ephemeral: true });

    const guild = interaction.guild;
    if (!guild) return interaction.editReply("No guild context.");

    try {
      const invites = await guild.invites.fetch();

      const totals = new Map();
      invites.forEach(inv => {
        const inviterId = inv.inviterId;
        if (!inviterId) return;
        const uses = inv.uses ?? 0;
        totals.set(inviterId, (totals.get(inviterId) || 0) + uses);
      });

      const db = readDb();

      for (const [userId, totalUses] of totals.entries()) {
        if (!db[userId]) db[userId] = { total: 0, bonus: 0 };
        db[userId].total = totalUses;
      }

      writeDb(db);

      // 2. Edit the deferred reply
      await interaction.editReply(`✅ Synced invites for ${totals.size} inviters in ${guild.name}.`);
    } catch (error) {
      console.error(error);
      await interaction.editReply("❌ Error syncing invites.");
    }
  }
};
