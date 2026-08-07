const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('node:path');

const DB_FILE = path.join(__dirname, '..', 'data', 'invites.json');

function readInviteDb() {
  if (!fs.existsSync(DB_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeInviteDb(db) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('addinvites')
    .setDescription('ADMIN: Manually add bonus invites to a user')
    .addUserOption(opt => opt.setName('user').setDescription('User').setRequired(true))
    .addIntegerOption(opt => opt.setName('amount').setDescription('Amount').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const user = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');

    const db = readInviteDb();
    if (!db[user.id]) db[user.id] = { total: 0, bonus: 0 };
    db[user.id].bonus += amount;
    writeInviteDb(db);

    await interaction.editReply(`✅ Added **${amount}** bonus invite${amount === 1 ? '' : 's'} to **${user.tag}**`);
  }
};
