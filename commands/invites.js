const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const {
  readInviteDb,
  getUserInvites,
  validInvites,
  getInviterFor
} = require('../utils/inviteDb');
const { BRAND, brandFooter } = require('../utils/ui');

const TIERS = [
  { invites: 5, reward: '3× Kill Crate keys' },
  { invites: 10, reward: '1× Premium crate key' },
  { invites: 25, reward: 'Vanguard rank (7 days)' },
  { invites: 35, reward: 'Vanguard rank (map)' },
  { invites: 50, reward: 'Serpent rank (map)' }
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invites')
    .setDescription('Check invite stats and reward progress')
    .addUserOption((opt) => opt.setName('user').setDescription('Check another user')),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      const db = readInviteDb();
      const user = interaction.options.getUser('user') || interaction.user;
      const data = getUserInvites(db, user.id);
      const valid = validInvites(data);

      const unlocked = TIERS.filter((t) => valid >= t.invites);
      const next = TIERS.find((t) => valid < t.invites);
      const remaining = next ? next.invites - valid : 0;

      const invitedBy = getInviterFor(db, user.id);
      let invitedByLine = '*Unknown / vanity / unretracked*';
      if (invitedBy?.inviterId) {
        invitedByLine = `<@${invitedBy.inviterId}>`;
        if (invitedBy.leftAt) invitedByLine += ' *(left after join)*';
      }

      const embed = new EmbedBuilder()
        .setColor(BRAND.colors.apex)
        .setAuthor({
          name: `${user.username} — invites`,
          iconURL: user.displayAvatarURL({ size: 128 })
        })
        .addFields(
          {
            name: 'Stats',
            value: [
              `**${valid}** valid invites`,
              `**${data.joins}** joins · **${data.leaves}** leaves`,
              data.bonus ? `**${data.bonus}** bonus` : null,
              '_Leaves reduce valid invites._'
            ]
              .filter(Boolean)
              .join('\n'),
            inline: true
          },
          {
            name: 'Invited by',
            value: invitedByLine,
            inline: true
          },
          {
            name: 'Unlocked',
            value:
              unlocked.length > 0
                ? unlocked.map((t) => `✅ **${t.invites}** — ${t.reward}`).join('\n')
                : '*None yet*',
            inline: false
          },
          {
            name: 'Next',
            value: next
              ? `**${next.invites}** — ${next.reward}\n\`${remaining} valid invite${remaining === 1 ? '' : 's'} to go\``
              : '**All milestones unlocked**',
            inline: false
          }
        )
        .setFooter(brandFooter())
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error(error);
      await interaction.editReply('❌ Could not load invites. Try `/syncinvites` first.');
    }
  }
};
