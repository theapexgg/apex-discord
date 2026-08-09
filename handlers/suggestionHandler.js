const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ChannelType
} = require('discord.js');
const { BRAND, brandFooter, createBaseEmbed, responseContent } = require('../utils/ui');

const SUGGESTION_CHANNEL_ID = () => process.env.SUGGESTION_CHANNEL_ID?.trim();

function buildSuggestModal() {
  const modal = new ModalBuilder()
    .setCustomId('suggest_modal')
    .setTitle('Submit a Suggestion');

  const titleInput = new TextInputBuilder()
    .setCustomId('suggest_title')
    .setLabel('Title')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('Short summary — e.g. Duels queue improvements')
    .setMaxLength(100)
    .setRequired(true);

  const detailInput = new TextInputBuilder()
    .setCustomId('suggest_detail')
    .setLabel('Details')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('What should change, why it helps, and any specifics…')
    .setMaxLength(1500)
    .setRequired(true);

  modal.addComponents(
    new ActionRowBuilder().addComponents(titleInput),
    new ActionRowBuilder().addComponents(detailInput)
  );
  return modal;
}

function buildSuggestPanelEmbed() {
  return createBaseEmbed({
    title: 'Suggestions',
    description: [
      'Have an idea that would improve **THE APEX**?',
      'Submit it below — the community votes with reactions.',
      '',
      '**Tips for a strong suggestion**',
      '• Clear title and concrete details',
      '• Explain the benefit to players',
      '• One idea per submission',
      '',
      'Private / staff-only ideas belong in a **Feature Request** ticket instead.'
    ].join('\n')
  }).addFields({
    name: 'How voting works',
    value: '👍 support · 👎 oppose — staff review popular ideas.',
    inline: false
  });
}

function buildSuggestPanelRow() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('suggest_open')
      .setLabel('Submit Suggestion')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('💡')
  );
}

function buildSuggestionEmbed(interaction, title, detail) {
  return new EmbedBuilder()
    .setColor(BRAND.colors.apex)
    .setAuthor({
      name: interaction.user.username,
      iconURL: interaction.user.displayAvatarURL({ size: 128 })
    })
    .setTitle(title)
    .setDescription(detail)
    .addFields(
      { name: 'Status', value: 'Open for community voting', inline: true },
      { name: 'Submitted by', value: `<@${interaction.user.id}>`, inline: true },
      { name: 'Vote', value: '👍 Support · 👎 Oppose', inline: false }
    )
    .setFooter(brandFooter())
    .setTimestamp();
}

async function postToSuggestionChannel(channel, embed, title) {
  if (channel.type === ChannelType.GuildForum) {
    const thread = await channel.threads.create({
      name: title.slice(0, 100),
      message: { embeds: [embed] }
    });
    return thread.fetchStarterMessage();
  }

  if (typeof channel.send === 'function') {
    return channel.send({ embeds: [embed] });
  }

  return null;
}

async function handleSuggestModal(interaction) {
  const channelId = SUGGESTION_CHANNEL_ID();
  if (!channelId) {
    return interaction.reply({
      content: responseContent('❌', 'Suggestion channel is not configured.'),
      ephemeral: true
    });
  }

  await interaction.deferReply({ ephemeral: true });

  const title = interaction.fields.getTextInputValue('suggest_title').trim();
  const detail = interaction.fields.getTextInputValue('suggest_detail').trim();
  const embed = buildSuggestionEmbed(interaction, title, detail);

  const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
  if (!channel) {
    return interaction.editReply({
      content: responseContent('❌', 'Suggestion channel not found. Ask an admin to check `SUGGESTION_CHANNEL_ID`.')
    });
  }

  const allowed = channel.type === ChannelType.GuildForum || channel.isTextBased();
  if (!allowed) {
    return interaction.editReply({
      content: responseContent('❌', 'Suggestions must post to a text or forum channel.')
    });
  }

  let msg;
  try {
    msg = await postToSuggestionChannel(channel, embed, title);
  } catch (err) {
    console.error('[suggest] Failed to post:', err);
    return interaction.editReply({
      content: responseContent(
        '❌',
        'Could not post your suggestion. The bot needs **Send Messages** and **Add Reactions** there.'
      )
    });
  }

  if (!msg) {
    return interaction.editReply({
      content: responseContent('❌', 'That channel cannot receive messages.')
    });
  }

  await msg.react('👍').catch(() => {});
  await msg.react('👎').catch(() => {});

  const link =
    channel.type === ChannelType.GuildForum
      ? `<#${msg.channelId}>`
      : `<#${channelId}>`;

  return interaction.editReply({
    content: responseContent('✅', `Suggestion posted in ${link}`)
  });
}

async function handleSuggestButton(interaction) {
  await interaction.showModal(buildSuggestModal());
}

module.exports = {
  buildSuggestModal,
  buildSuggestPanelEmbed,
  buildSuggestPanelRow,
  handleSuggestModal,
  handleSuggestButton
};
