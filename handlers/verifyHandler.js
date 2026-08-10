const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} = require('discord.js');
const { readVerifyDb, writeVerifyDb, getByDiscordId } = require('../utils/verifyDb');
const { BRAND, brandFooter } = require('../utils/ui');

const VERIFIED_ROLE_ID = process.env.VERIFIED_ROLE_ID;
const VERIFY_STAFF_CHANNEL_ID = process.env.VERIFY_STAFF_CHANNEL_ID;
const VERIFY_API_URL = process.env.VERIFY_API_URL;
const VERIFY_API_SECRET = process.env.VERIFY_API_SECRET;

// ── /verify start ─────────────────────────────────────────────────────────────

async function handleVerifyStart(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const ign = interaction.options.getString('ign');
  const db = readVerifyDb();
  const existing = getByDiscordId(db, interaction.user.id);

  if (existing?.status === 'verified') {
    return interaction.editReply(
      `❌ You are already verified as **${existing.ign}**. Use \`/verify status\` to check.`
    );
  }
  if (existing?.status === 'pending') {
    return interaction.editReply(
      `❌ You already have a pending verification for **${existing.ign}**. Staff will review it shortly.`
    );
  }

  // Phase 2: code-challenge flow when API is configured
  if (VERIFY_API_URL && VERIFY_API_SECRET) {
    return startApiFlow(interaction, ign, db);
  }

  // Phase 1: staff-approval flow
  return startStaffFlow(interaction, ign, db);
}

async function startStaffFlow(interaction, ign, db) {
  if (!VERIFY_STAFF_CHANNEL_ID) {
    return interaction.editReply(
      '❌ Verification is not configured on this server. Contact an admin.'
    );
  }

  db[interaction.user.id] = {
    discordId: interaction.user.id,
    ign,
    status: 'pending',
    flow: 'staff',
    submittedAt: Date.now(),
    minecraftUuid: null,
    linkedAt: null,
    approvedBy: null,
    deniedBy: null
  };
  writeVerifyDb(db);

  const embed = new EmbedBuilder()
    .setColor(0xf6c453)
    .setTitle('IGN Verification Request')
    .addFields(
      { name: 'Discord', value: `<@${interaction.user.id}> (${interaction.user.tag})`, inline: true },
      { name: 'IGN', value: `\`${ign}\``, inline: true },
      { name: 'Submitted', value: `<t:${Math.floor(Date.now() / 1000)}:R>`, inline: true }
    )
    .setFooter(brandFooter())
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`verify_approve:${interaction.user.id}`)
      .setLabel('Approve')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`verify_deny:${interaction.user.id}`)
      .setLabel('Deny')
      .setStyle(ButtonStyle.Danger)
  );

  const staffChannel = await interaction.guild.channels.fetch(VERIFY_STAFF_CHANNEL_ID).catch(() => null);
  if (!staffChannel) {
    return interaction.editReply('❌ Verification channel is misconfigured. Contact an admin.');
  }

  await staffChannel.send({ embeds: [embed], components: [row] });
  await interaction.editReply(
    `✅ Verification request submitted for **${ign}**.\nStaff will review shortly and grant your Verified role.`
  );
}

async function startApiFlow(interaction, ign, db) {
  const linkApi = require('../services/linkApi');
  try {
    const { code, expiresAt } = await linkApi.createLink(interaction.user.id);

    db[interaction.user.id] = {
      discordId: interaction.user.id,
      ign,
      status: 'pending',
      flow: 'api',
      code,
      codeExpiresAt: expiresAt,
      submittedAt: Date.now(),
      minecraftUuid: null,
      linkedAt: null
    };
    writeVerifyDb(db);

    await interaction.editReply([
      `Your verification code is: \`${code}\``,
      '',
      '**Step 1:** Join the server at `play.theapex.gg`',
      `**Step 2:** Run \`/discord ${code}\` in-game`,
      '**Step 3:** The bot will grant your Verified role automatically.',
      '',
      `Code expires <t:${Math.floor(expiresAt / 1000)}:R>.`
    ].join('\n'));

    pollForConfirmation(interaction.user.id, interaction.guild, interaction);
  } catch (err) {
    console.error('[verify] Link API error:', err.message);
    await interaction.editReply(
      '❌ Verification service is unavailable. Try again later or contact staff.'
    );
  }
}

function pollForConfirmation(discordId, guild, interaction) {
  const linkApi = require('../services/linkApi');
  const maxAttempts = 30; // 30 × 10 s = 5 min
  let attempts = 0;

  const interval = setInterval(async () => {
    attempts++;
    if (attempts >= maxAttempts) {
      clearInterval(interval);
      return;
    }
    try {
      const result = await linkApi.checkLink(discordId);
      if (!result || result.status !== 'confirmed') return;

      clearInterval(interval);
      const db = readVerifyDb();
      const record = db[discordId];
      if (!record || record.status === 'verified') return;

      record.status = 'verified';
      record.minecraftUuid = result.minecraftUuid;
      record.ign = result.ign;
      record.linkedAt = Date.now();
      writeVerifyDb(db);

      await grantVerifiedRole(guild, discordId, result.ign);
      const { syncWebsiteAccount } = require('../services/websiteSync');
      await syncWebsiteAccount({
        discordId,
        uuid: result.minecraftUuid,
        ign: result.ign
      });

      interaction.followUp({
        content: `✅ Successfully verified as **${result.ign}**! Your Verified role has been granted.`,
        ephemeral: true
      }).catch(() => {});
    } catch {
      // Silently ignore individual poll errors
    }
  }, 10_000);
}

// ── /verify status ────────────────────────────────────────────────────────────

async function handleVerifyStatus(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const db = readVerifyDb();
  const record = getByDiscordId(db, interaction.user.id);

  if (!record) {
    return interaction.editReply(
      'You have not started a verification yet. Use `/verify start <ign>` to begin.'
    );
  }

  const statusLabel = {
    pending: '⏳ Pending review',
    verified: '✅ Verified',
    denied: '❌ Denied'
  }[record.status] ?? record.status;

  const embed = new EmbedBuilder()
    .setColor(
      record.status === 'verified' ? 0x57f287
        : record.status === 'denied' ? 0xed4245
          : 0xf6c453
    )
    .setTitle('Your Verification Status')
    .addFields(
      { name: 'IGN', value: `\`${record.ign}\``, inline: true },
      { name: 'Status', value: statusLabel, inline: true }
    )
    .setFooter(brandFooter());

  if (record.linkedAt) {
    embed.addFields({
      name: 'Linked',
      value: `<t:${Math.floor(record.linkedAt / 1000)}:R>`,
      inline: true
    });
  }

  await interaction.editReply({ embeds: [embed] });
}

// ── /verify unlink (admin) ────────────────────────────────────────────────────

async function handleVerifyUnlink(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
    return interaction.reply({ content: '❌ Admin only.', ephemeral: true });
  }

  await interaction.deferReply({ ephemeral: true });
  const target = interaction.options.getUser('user');
  const db = readVerifyDb();

  if (!db[target.id]) {
    return interaction.editReply(`❌ No verification record found for **${target.tag}**.`);
  }

  const { ign } = db[target.id];
  delete db[target.id];
  writeVerifyDb(db);

  const member = await interaction.guild.members.fetch(target.id).catch(() => null);
  if (member && VERIFIED_ROLE_ID) {
    await member.roles.remove(VERIFIED_ROLE_ID).catch(() => {});
  }

  await interaction.editReply(`✅ Unlinked **${target.tag}** (was \`${ign}\`).`);
}

// ── Button handler (staff approve / deny) ─────────────────────────────────────

async function handleVerifyButton(interaction) {
  const isStaff =
    interaction.member.permissions.has(PermissionFlagsBits.Administrator) ||
    (process.env.TICKET_STAFF_ROLE_ID &&
      interaction.member.roles.cache.has(process.env.TICKET_STAFF_ROLE_ID));

  if (!isStaff) {
    return interaction.reply({ content: '❌ Staff only.', ephemeral: true });
  }

  await interaction.deferUpdate();

  const [action, targetDiscordId] = interaction.customId.split(':');
  const db = readVerifyDb();
  const record = db[targetDiscordId];

  if (!record || record.status !== 'pending') {
    await interaction.followUp({
      content: '❌ This verification is no longer pending.',
      ephemeral: true
    });
    return interaction.message.edit({ components: [] }).catch(() => {});
  }

  const guild = interaction.guild;
  const member = await guild.members.fetch(targetDiscordId).catch(() => null);

  if (action === 'verify_approve') {
    record.status = 'verified';
    record.linkedAt = Date.now();
    record.approvedBy = interaction.user.id;
    writeVerifyDb(db);

    await grantVerifiedRole(guild, targetDiscordId, record.ign);
    const { syncWebsiteAccount } = require('../services/websiteSync');
    // Staff flow may not have UUID yet — API resolves by IGN if uuid missing on next migrate;
    // attempt sync when we can look up later. Prefer IGN-only upsert via empty uuid skip.
    if (record.minecraftUuid) {
      await syncWebsiteAccount({
        discordId: targetDiscordId,
        uuid: record.minecraftUuid,
        ign: record.ign
      });
    }

    await interaction.message.edit({
      embeds: [
        EmbedBuilder.from(interaction.message.embeds[0])
          .setColor(0x57f287)
          .setTitle('IGN Verification — Approved')
          .addFields({ name: 'Approved by', value: `<@${interaction.user.id}>`, inline: true })
      ],
      components: []
    }).catch(() => {});

    member?.send(`✅ Your IGN **${record.ign}** has been verified! Welcome to APEX.`).catch(() => {});
  }

  if (action === 'verify_deny') {
    record.status = 'denied';
    record.deniedBy = interaction.user.id;
    writeVerifyDb(db);

    await interaction.message.edit({
      embeds: [
        EmbedBuilder.from(interaction.message.embeds[0])
          .setColor(0xed4245)
          .setTitle('IGN Verification — Denied')
          .addFields({ name: 'Denied by', value: `<@${interaction.user.id}>`, inline: true })
      ],
      components: []
    }).catch(() => {});

    member?.send(
      `❌ Your verification for **${record.ign}** was denied. Re-submit with \`/verify start\` or contact staff.`
    ).catch(() => {});
  }
}

// ── Shared helper ─────────────────────────────────────────────────────────────

async function grantVerifiedRole(guild, discordId, ign) {
  if (!VERIFIED_ROLE_ID) return;
  const member = await guild.members.fetch(discordId).catch(() => null);
  if (!member) return;
  await member.roles.add(VERIFIED_ROLE_ID).catch(() => {});
  await member.setNickname(ign).catch(() => {}); // fails silently for server owner
}

module.exports = {
  handleVerifyStart,
  handleVerifyStatus,
  handleVerifyUnlink,
  handleVerifyButton
};
