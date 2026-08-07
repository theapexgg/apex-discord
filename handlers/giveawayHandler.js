const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder
} = require('discord.js');
const { readGiveawayDb, writeGiveawayDb, getGiveawayById } = require('../utils/giveawayDb');

const GIVEAWAY_CHANNEL_ID = process.env.GIVEAWAY_CHANNEL_ID;
const LOG_CHANNEL_ID = process.env.TICKET_LOG_CHANNEL_ID;

async function log(guild, msg) {
  if (!LOG_CHANNEL_ID) return;
  const ch = await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
  if (ch) ch.send(msg).catch(() => {});
}

/**
 * Creates professional network-style giveaway embed (Archon/InvadedLands/MMC/CavePvP)
 * Clean, emoji-free, footer-free design with inline fields
 */
function giveawayEmbed(prize, endsAt, winners, requirements, entries = 0) {
  return new EmbedBuilder()
    .setColor(0xeaaa00)
    .setTitle('GIVEAWAY')
    .setThumbnail('https://i.imgur.com/lsIgFIo.jpeg')

    .addFields(
      {
        name: 'PRIZE',
        value: prize,
        inline: false
      },
      {
        name: 'WINNERS',
        value: `${winners}`,
        inline: true
      },
      {
        name: 'ENTRIES',
        value: `${entries}`,
        inline: true
      },
      {
        name: 'REQUIREMENTS',
        value: requirements,
        inline: true
      },
      {
        name: 'ENDS',
        value: `<t:${Math.floor(endsAt / 1000)}:R>\n<t:${Math.floor(endsAt / 1000)}:F>`,
        inline: false
      }
    );
}

function giveawayButton() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('giveaway_enter')
      .setLabel('ENTER GIVEAWAY')
      .setStyle(ButtonStyle.Success)
  );
}

/**
 * Ended giveaway embed (no entries)
 */
function endedNoEntriesEmbed(prize) {
  return new EmbedBuilder()
    .setColor(0x808080)
    .setTitle('GIVEAWAY ENDED')
    .setThumbnail('https://i.imgur.com/lsIgFIo.jpeg')
    .addFields(
      {
        name: 'PRIZE',
        value: prize,
        inline: false
      },
      {
        name: 'RESULT',
        value: 'No valid entries',
        inline: true
      }
    )
    .setTimestamp();
}

/**
 * Winners embed
 */
function winnersEmbed(prize, winnerMentions, winnerCount) {
  return new EmbedBuilder()
    .setColor(0xf6c453)
    .setTitle('GIVEAWAY ENDED')
    .setThumbnail('https://i.imgur.com/lsIgFIo.jpeg')
    .addFields(
      {
        name: 'PRIZE',
        value: prize,
        inline: false
      },
      {
        name: winnerCount === 1 ? 'WINNER' : 'WINNERS',
        value: winnerMentions,
        inline: false
      }
    )
    .setTimestamp();
}

/**
 * Reroll embed
 */
function rerollEmbed(prize, winnerMentions, winnerCount) {
  return new EmbedBuilder()
    .setColor(0xf6c453)
    .setTitle('GIVEAWAY REROLLED')
    .setThumbnail('https://i.imgur.com/lsIgFIo.jpeg')
    .addFields(
      {
        name: 'PRIZE',
        value: prize,
        inline: false
      },
      {
        name: 'NEW ' + (winnerCount === 1 ? 'WINNER' : 'WINNERS'),
        value: winnerMentions,
        inline: false
      }
    )
    .setTimestamp();
}

async function createGiveaway(interaction, prize, durationMin, winners, requirements) {
  const { guild } = interaction;
  const channel = await guild.channels.fetch(GIVEAWAY_CHANNEL_ID).catch(() => null);
  if (!channel?.isTextBased()) throw new Error('Invalid giveaway channel');

  const endsAt = Date.now() + durationMin * 60 * 1000;
  const embed = giveawayEmbed(prize, endsAt, winners, requirements, 0);

  const msg = await channel.send({
    content: '@everyone **NEW GIVEAWAY**',
    embeds: [embed],
    components: [giveawayButton()]
  });

  const db = readGiveawayDb();
  db[msg.id] = {
    messageId: msg.id,
    channelId: channel.id,
    guildId: guild.id,
    prize,
    winners,
    requirements,
    endsAt,
    entries: [],
    ended: false,
    createdBy: interaction.user.id,
    createdAt: Date.now()
  };
  writeGiveawayDb(db);

  await log(guild, `Giveaway started by <@${interaction.user.id}>: **${prize}** (${winners} winner${winners > 1 ? 's' : ''}, ${durationMin}m)`);

  setTimeout(() => endGiveaway(guild, msg.id), durationMin * 60 * 1000);
}

async function handleEntry(interaction) {
  const { user, message, guild } = interaction;
  const db = readGiveawayDb();
  const giveaway = getGiveawayById(db, message.id);

  if (!giveaway) return interaction.reply({ content: 'Giveaway not found', ephemeral: true });
  if (giveaway.ended) return interaction.reply({ content: 'This giveaway has ended', ephemeral: true });
  if (giveaway.entries.includes(user.id)) return interaction.reply({ content: 'Already entered', ephemeral: true });

  giveaway.entries.push(user.id);
  writeGiveawayDb(db);

  await interaction.reply({ content: 'Entered successfully', ephemeral: true });

  const channel = await guild.channels.fetch(giveaway.channelId).catch(() => null);
  if (channel) {
    const msg = await channel.messages.fetch(giveaway.messageId).catch(() => null);
    if (msg) {
      const updatedEmbed = giveawayEmbed(
        giveaway.prize,
        giveaway.endsAt,
        giveaway.winners,
        giveaway.requirements,
        giveaway.entries.length
      );
      await msg.edit({ embeds: [updatedEmbed], components: [giveawayButton()] }).catch(() => {});
    }
  }
}

async function endGiveaway(guild, messageId) {
  const db = readGiveawayDb();
  const giveaway = getGiveawayById(db, messageId);

  if (!giveaway || giveaway.ended) return;

  giveaway.ended = true;
  giveaway.endedAt = Date.now();

  const channel = await guild.channels.fetch(giveaway.channelId).catch(() => null);
  if (!channel) {
    writeGiveawayDb(db);
    return;
  }

  const msg = await channel.messages.fetch(giveaway.messageId).catch(() => null);
  if (!msg) {
    writeGiveawayDb(db);
    return;
  }

  if (giveaway.entries.length === 0) {
    await msg.edit({
      embeds: [endedNoEntriesEmbed(giveaway.prize)],
      components: []
    });
    await log(guild, `Giveaway ended with no entries: **${giveaway.prize}**`);
    writeGiveawayDb(db);
    return;
  }

  const winnerCount = Math.min(giveaway.winners, giveaway.entries.length);
  const shuffled = [...giveaway.entries].sort(() => Math.random() - 0.5);
  const winnerIds = shuffled.slice(0, winnerCount);
  giveaway.winnerIds = winnerIds;

  const winnerMentions = winnerIds.map(id => `<@${id}>`).join(', ');

  await msg.edit({
    embeds: [winnersEmbed(giveaway.prize, winnerMentions, winnerCount)],
    components: []
  });

  await channel.send(`Congratulations ${winnerMentions}!\nYou won **${giveaway.prize}**!`);
  await log(guild, `Giveaway ended: **${giveaway.prize}** → ${winnerMentions}`);

  writeGiveawayDb(db);
}

async function handleReroll(interaction) {
  const { message, guild, user } = interaction;
  const db = readGiveawayDb();
  const giveaway = getGiveawayById(db, message.id);

  if (!giveaway) return interaction.reply({ content: 'Giveaway not found', ephemeral: true });
  if (!giveaway.ended) return interaction.reply({ content: 'Giveaway still active', ephemeral: true });
  if (giveaway.entries.length === 0) return interaction.reply({ content: 'No entries to reroll', ephemeral: true });

  await interaction.deferReply();

  const winnerCount = Math.min(giveaway.winners, giveaway.entries.length);
  const shuffled = [...giveaway.entries].sort(() => Math.random() - 0.5);
  const newWinnerIds = shuffled.slice(0, winnerCount);
  giveaway.winnerIds = newWinnerIds;
  giveaway.rerolledAt = Date.now();
  giveaway.rerolledBy = user.id;

  const winnerMentions = newWinnerIds.map(id => `<@${id}>`).join(', ');

  await message.edit({ embeds: [rerollEmbed(giveaway.prize, winnerMentions, winnerCount)] });
  await interaction.editReply(`Rerolled! New winner${winnerCount > 1 ? 's' : ''}: ${winnerMentions}`);
  await log(guild, `Giveaway rerolled by <@${user.id}>: **${giveaway.prize}** → ${winnerMentions}`);

  writeGiveawayDb(db);
}

module.exports = {
  createGiveaway,
  handleEntry,
  endGiveaway,
  handleReroll,
  giveawayEmbed
};
