module.exports = {
  name: 'messageCreate',
  execute(message) {
    if (message.author.bot || !message.guild || !message.channel.isTextBased()) return;

    const content = message.content.toLowerCase().trim();

    if (
      content === 'ip' ||
      content === 'ip?' ||
      content.includes('ip?') ||
      (content.includes('what') && content.includes('ip')) ||
      content.includes('server ip') ||
      content.includes('ip address')
    ) {
      message.reply('play.theapex.gg');
    }
  }
};
