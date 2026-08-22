const { SlashCommandBuilder } = require('discord.js');
const { createBaseEmbed } = require('../utils/ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show all available commands'),

  async execute(interaction) {
    const embed = createBaseEmbed({
      title: 'Command Hub',
      description: 'Player tools and staff commands for THE APEX.'
    }).addFields(
      {
        name: 'Player',
        value: [
          '`/onboarding` — Quick-start guide',
          '`/suggest` — Submit a public improvement idea',
          '`/invites` — Invite stats & rewards',
          '`/whoinvited` — See who invited someone',
          '`/leaderboard` — Top inviters',
          '`/verify start <ign>` — Link Minecraft to Discord',
          '`/verify status` — Check verification',
          '`/ticket add` / `/ticket remove` — Add or remove someone in your ticket',
          '`/ticket info` — Ticket details'
        ].join('\n'),
        inline: false
      },
      {
        name: 'Staff / Admin',
        value: [
          '`/announce` — Server announcement',
          '`/strike` — Post a strike notice (#strikes)',
          '`/rules` — Post rules embed (#rules)',
          '`/helppanel` — Post help/support info (#help)',
          '`/inviterewards` — DM yourself the Invite Rewards embed',
          '`/suggestpanel` — Post suggestions panel (Submit button)',
          '`/changelog` — Publish patch notes',
          '`/poll` — Reaction poll',
          '`/tickets` — Post support ticket panel',
          '`/ticket claim` / `rename` / `close` / `transcript` — Manage a ticket',
          '`/giveaway` / `/reroll` — Giveaways',
          '`/addinvites` — Bonus invites (+/−)',
          '`/clearinvites` — Clear user or all invite data',
          '`/syncinvites` — Recalc joins from Discord invites',
          '`/verify unlink` — Remove a verification'
        ].join('\n'),
        inline: false
      }
    );

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
