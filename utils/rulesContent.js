const { createBaseEmbed } = require('./ui');

const TICKET_PANEL_CHANNEL_ID =
  process.env.TICKET_PANEL_CHANNEL_ID?.trim() || '1450236356357001458';
const TICKET_PANEL_MENTION = `<#${TICKET_PANEL_CHANNEL_ID}>`;

/** @param {{ type?: string, title: string, summary: string, fields?: { name: string, value: string, inline?: boolean }[] }} opts */
function ruleEmbed({ type = 'apex', title, summary, fields = [] }) {
  const embed = createBaseEmbed({ type, title, description: summary });
  if (fields.length) embed.addFields(fields);
  return embed;
}

function buildRulesEmbeds() {
  return [
    ruleEmbed({
      title: 'The APEX — Server Rules',
      summary: [
        'These rules apply to everyone on **The APEX**.',
        '',
        'Play fair, respect people, listen to staff.'
      ].join('\n'),
      fields: [
        {
          name: 'The basics',
          value: [
            '• Don\'t cheat, exploit, or ruin the game for others',
            '• Respect players and staff',
            '• **Staff calls are final**'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Reports & appeals',
          value: [
            '**Report someone** — `/report` in-game',
            `**Appeal a ban/mute** — open a ticket in ${TICKET_PANEL_MENTION}`
          ].join('\n'),
          inline: false
        },
        {
          name: 'What\'s covered below',
          value: [
            '• Combat & Cheating',
            '• Exploits & Duping',
            '• Chat & Conduct',
            '• Accounts & Alts',
            '• Clans & Strikes',
            '• Revives & Rollbacks',
            '• Reporting & Appeals'
          ].join('\n'),
          inline: false
        }
      ]
    }),

    ruleEmbed({
      title: 'Combat & Cheating',
      summary: 'If you need a hacked client to win a fight, you don\'t belong here.',
      fields: [
        {
          name: 'Banned cheats (examples)',
          value: [
            'KillAura, Aimbot, Triggerbot',
            'Reach, Velocity, Anti-Knockback',
            'Fly, Speed, BHop',
            'X-Ray, ESP, Tracers',
            'Autoclickers / macros for PvP'
          ].join('\n'),
          inline: false
        },
        {
          name: 'What happens',
          value: [
            'Caught cheating → punished on the spot',
            'Keep doing it → longer bans, Jail, perm ban',
            'Worst cases → **blacklisted**'
          ].join('\n'),
          inline: false
        }
      ]
    }),

    ruleEmbed({
      title: 'Exploits & Duping',
      summary: 'Don\'t abuse bugs, dupe items, or screw with the economy. Same punishments as cheating.',
      fields: [
        {
          name: 'Don\'t do this',
          value: [
            'Abusing glitches for free items or money',
            'Duping anything',
            'Scamming / fraudulent trades',
            'Using broken mechanics on purpose'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Found a bug?',
          value: [
            'Tell staff. Don\'t use it, don\'t tell your mates to abuse it.',
            'Good reports can get rewarded depending on how bad the bug is.'
          ].join('\n'),
          inline: false
        }
      ]
    }),

    ruleEmbed({
      title: 'Chat & Conduct',
      summary: 'It\'s a PvP server, not a toxicity contest. Keep chat readable.',
      fields: [
        {
          name: 'English only',
          value: 'In-game chat must be **English only** so staff and other players can read it.',
          inline: false
        },
        {
          name: 'Don\'t',
          value: [
            'Harass people, slurs, hate speech, threats',
            'Spam or flood chat',
            'Disrespecting staff',
            'Advertise other servers'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Mutes',
          value: [
            'Spam / ads can get you auto-muted.',
            'Keep at it and mutes get longer.'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Server advertising',
          value: '**Instant perm ban.**',
          inline: false
        }
      ]
    }),

    ruleEmbed({
      title: 'Accounts & Alts',
      summary: 'Your account, your problem. Alts to dodge bans or farm stuff aren\'t allowed.',
      fields: [
        {
          name: 'No alts for',
          value: [
            'Ban evasion',
            'Sharing accounts to dodge punishments'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Note',
          value: [
            'We can link accounts and ban the lot of them.',
            'See something sus? `/report` it.'
          ].join('\n'),
          inline: false
        }
      ]
    }),

    ruleEmbed({
      title: 'Clans & Strikes',
      summary: 'Clan leaders are responsible for their members. If your clan keeps breaking rules, the whole clan pays for it.',
      fields: [
        {
          name: 'Strike penalties',
          value: 'Staff issue strikes when a clan or member seriously breaks rules.',
          inline: false
        },
        {
          name: '1st Strike',
          value: '**−10%** clan points',
          inline: true
        },
        {
          name: '2nd Strike',
          value: '**−20%** clan points',
          inline: true
        },
        {
          name: '3rd Strike',
          value: '**Clan disbanded**',
          inline: true
        },
        {
          name: 'One team, one payout',
          value: [
            'Don\'t make a second clan with the same people just to grab another **Team Top** prize.',
            'Same roster / same group running multiple clans = one reward. Staff can void payouts, merge clans, or punish everyone involved.'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Heads up',
          value: [
            'Strikes show on `/clan info`',
            'Online members get pinged',
            'Server announcement goes out'
          ].join('\n'),
          inline: false
        }
      ]
    }),

    ruleEmbed({
      title: 'Revives & Rollbacks',
      summary: 'We can revive or rollback losses in some cases — not every death or disconnect qualifies. Staff decide based on proof and what actually happened.',
      fields: [
        {
          name: 'Evidence required',
          value: [
            'You need a **video clip** or enough proof to show what happened.',
            'No clip / no proof = we probably can\'t help.',
            'Report it as soon as you can — old requests are harder to verify.'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Usually eligible',
          value: [
            'Confirmed **server bugs** that caused a death or item loss',
            'Lag/crashes on **our side**, when staff can verify it'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Not eligible',
          value: [
            'Your internet dropping',
            'Your PC crashing or freezing',
            'Client issues on your end',
            'Combat logging, dying fairly, or losing a fight normally'
          ].join('\n'),
          inline: false
        },
        {
          name: 'How to request',
          value: `Open a ticket in ${TICKET_PANEL_MENTION} with your IGN, what you lost, when it happened, and your clip.`,
          inline: false
        }
      ]
    }),

    ruleEmbed({
      title: 'Reporting & Appeals',
      summary: 'We check reports. Cheat, exploit, or dupe on purpose and you will be banned.',
      fields: [
        {
          name: 'Report in-game',
          value: [
            'Use `/report`, pick the right category.',
            'Screenshots or clips help a lot.'
          ].join('\n'),
          inline: false
        },
        {
          name: 'Appeal a punishment',
          value: [
            `Open a ticket in ${TICKET_PANEL_MENTION}.`,
            'Put your IGN, what you were banned/muted for, and your side of it.'
          ].join('\n'),
          inline: false
        }
      ]
    })
  ];
}

module.exports = { buildRulesEmbeds };
