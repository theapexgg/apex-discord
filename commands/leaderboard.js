const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path'); // Added path for consistency

const DB_FILE = path.join(__dirname, '../data/invites.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('View top 10 inviters'),

    async execute(interaction, client) {
        await interaction.deferReply(); // Fix timeout

        try {
            if (!fs.existsSync(DB_FILE)) {
                return interaction.editReply("❌ No invite data found. Run /syncinvites first.");
            }

            const inviteDb = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));

            const sorted = Object.entries(inviteDb)
                .map(([id, data]) => ({ id, total: data.total + data.bonus }))
                .sort((a, b) => b.total - a.total)
                .slice(0, 10);

            let desc = '**━━━━━━━━━━━━━━━━━━━━━━━━**\n';

            for (let i = 0; i < sorted.length; i++) {
                // Fetch user (can be slow, so defer is critical)
                const user = await client.users.fetch(sorted[i].id).catch(() => null);
                const username = user ? user.username : 'Unknown User';
                desc += `**#${i + 1}** ${username} — **${sorted[i].total}** invites\n`;
            }

            desc += '**━━━━━━━━━━━━━━━━━━━━━━━━**';

            const embed = new EmbedBuilder()
                .setColor(0xFFD700)
                .setTitle('🏆 Invite Leaderboard')
                .setDescription(desc)
                .setFooter({ text: 'The APEX • Compete for rewards' })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error(error);
            await interaction.editReply("❌ Error loading leaderboard.");
        }
    }
};
