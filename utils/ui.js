const { EmbedBuilder } = require('discord.js');

const BRAND = {
  name: 'APEX KitPvP',
  footer: 'APEX Network • play.theapex.gg',
  colors: {
    apex: 0xf8c141,
    info: 0xf8c141,
    success: 0x57f287,
    warning: 0xffa347,
    error: 0xe85d04
  }
};

function createBaseEmbed({ type = 'info', title, description }) {
  return new EmbedBuilder()
    .setColor(BRAND.colors[type] ?? BRAND.colors.info)
    .setTitle(title)
    .setDescription(description ?? '')
    .setFooter({ text: BRAND.footer })
    .setTimestamp();
}

function responseContent(icon, text) {
  return `${icon} ${text}`;
}

module.exports = {
  BRAND,
  createBaseEmbed,
  responseContent
};
