const { EmbedBuilder, ChannelType } = require('discord.js');

const SUGGESTION_CHANNEL_ID = process.env.SUGGESTION_CHANNEL_ID?.trim();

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

module.exports = {
  async handleModal(interaction) {
    if (!SUGGESTION_CHANNEL_ID) {
      return interaction.reply({
        content: '❌ Suggestion channel not configured. Set `SUGGESTION_CHANNEL_ID` in `.env`.',
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    const title = interaction.fields.getTextInputValue('suggest_title');
    const detail = interaction.fields.getTextInputValue('suggest_detail');

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setAuthor({ name: `${interaction.user.username}`, iconURL: interaction.user.displayAvatarURL() })
      .setTitle(title)
      .setDescription(detail)
      .setFooter({ text: 'React below to vote' })
      .setTimestamp();

    const channel = await interaction.guild.channels.fetch(SUGGESTION_CHANNEL_ID).catch(() => null);
    if (!channel) {
      return interaction.editReply({
        content: `❌ Suggestion channel not found (\`${SUGGESTION_CHANNEL_ID}\`). Check \`SUGGESTION_CHANNEL_ID\` in \`.env\`.`
      });
    }

    const allowed = channel.type === ChannelType.GuildForum || channel.isTextBased();
    if (!allowed) {
      return interaction.editReply({
        content:
          `❌ Suggestions must be posted to a **text** or **forum** channel. ` +
          `Channel <#${channel.id}> is type \`${channel.type}\` (not sendable).`
      });
    }

    let msg;
    try {
      msg = await postToSuggestionChannel(channel, embed, title);
    } catch (err) {
      console.error('[suggest] Failed to post:', err);
      return interaction.editReply({
        content: '❌ Could not post your suggestion. Check the bot has **Send Messages** and **Add Reactions** in that channel.'
      });
    }

    if (!msg) {
      return interaction.editReply({
        content: '❌ That channel cannot receive messages. Use a text or forum channel ID for `SUGGESTION_CHANNEL_ID`.'
      });
    }

    await msg.react('👍').catch(() => {});
    await msg.react('👎').catch(() => {});

    const link = channel.type === ChannelType.GuildForum ? `<#${msg.channelId}>` : `<#${SUGGESTION_CHANNEL_ID}>`;
    return interaction.editReply({ content: `✅ Suggestion posted in ${link}` });
  }
};
