const { EmbedBuilder } = require('discord.js');
const { BRAND, brandFooter } = require('./ui');

/** Invite reward ladder — shared by /invites and /inviterewards. */
const TIERS = [
  { invites: 5, reward: '3× Kill Crate keys' },
  { invites: 8, reward: '1× Premium crate key' },
  { invites: 10, reward: '5× Kill Crate keys' },
  { invites: 12, reward: '2× Premium crate keys' },
  { invites: 15, reward: 'Vanguard rank (3 days)' },
  { invites: 18, reward: '8× Kill Crate keys' },
  { invites: 20, reward: '3× Premium crate keys' },
  { invites: 25, reward: 'Vanguard rank (7 days)' },
  { invites: 40, reward: 'Vanguard rank (map)' }
];

function formatLadderLines() {
  return TIERS.map((t) => `**${t.invites}** — ${t.reward}`).join('\n');
}

/** Branded announcement embed for staff to copy/repost (e.g. #events). */
function buildInviteRewardsEmbed() {
  return new EmbedBuilder()
    .setColor(BRAND.colors.apex)
    .setTitle('Invite Rewards')
    .setDescription(
      [
        `Invite Rewards are **enabled** on **${BRAND.name}**.`,
        '',
        'Bring friends, climb the ladder, race the server.',
        'Track progress with `/invites` · check `/leaderboard`.',
        '',
        '_Leaves reduce valid invites — only people who stay count._'
      ].join('\n')
    )
    .addFields(
      {
        name: 'The race (5–25)',
        value:
          'Most of the rewards sit between **5** and **25** valid invites — short steps, frequent wins.',
        inline: false
      },
      {
        name: 'Ladder',
        value: formatLadderLines(),
        inline: false
      },
      {
        name: 'How to claim',
        value:
          'Open a support ticket or ask staff when you hit a milestone. Keep your invite link ready.',
        inline: false
      }
    )
    .setFooter(brandFooter())
    .setTimestamp();
}

module.exports = {
  TIERS,
  formatLadderLines,
  buildInviteRewardsEmbed
};
