const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../data/invites.json');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invites')
    .setDescription('Check invite rewards progress')
    .addUserOption(opt => opt.setName('user').setDescription('Check another user')),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      const dataDir = path.dirname(DB_FILE);
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

      let inviteDb = {};
      if (fs.existsSync(DB_FILE)) {
        inviteDb = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      }

      const user = interaction.options.getUser('user') || interaction.user;
      const data = inviteDb[user.id] || { total: 0, bonus: 0 };
      const total = data.total + data.bonus;

      // Updated tiers with your new rewards
      const tiers = [
        { invites: 5, reward: '🗝️ KILL CRATE KEY (3x)' },
        { invites: 10, reward: '❄️ WINTER CRATE KEY (1x)' },
        { invites: 25, reward: '⚔️ VANGUARD RANK (7 days)' },
        { invites: 35, reward: '⚔️ VANGUARD RANK (Season)' },
        { invites: 50, reward: '🐍 SERPENT RANK (Season)' }
      ];

      const unlockedTiers = tiers.filter(t => total >= t.invites);
      const nextTier = tiers.find(t => total < t.invites);
      const remaining = nextTier ? nextTier.invites - total : 0;

      const embed = new EmbedBuilder()
        .setColor(0xeaaa00) // Archon Gold
        .setAuthor({
          name: `${user.username}'s Invite Rewards`,
          iconURL: user.displayAvatarURL()
        })
        .addFields(
          {
            name: 'INVITE TOTALS',
            value: `**${total} Total Invites**\n`,
            inline: true
          },
          {
            name: '🏆 UNLOCKED REWARDS',
            value: unlockedTiers.length > 0
              ? unlockedTiers.map(t => `✅ **${t.invites}** → ${t.reward}`).join('\n')
              : '*No rewards unlocked yet*',
            inline: false
          },
          {
            name: '🎯 NEXT MILESTONE',
            value: remaining > 0
              ? `**${nextTier.invites}** → ${nextTier.reward}\n\`${remaining} invites remaining\``
              : '**MAXED OUT!**',
            inline: true
          }
        )
        .setFooter({ text: 'The APEX • Season 1 Invite Rewards | /syncinvites to refresh' })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error(error);
      await interaction.editReply("❌ Error loading invites. Run `/syncinvites` first.");
    }
  }
};
