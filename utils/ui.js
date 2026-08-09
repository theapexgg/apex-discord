const { EmbedBuilder } = require('discord.js');

const BRAND = {
  name: 'THE APEX',
  footer: 'APEX',
  /** Network mark used in embed footers / giveaways */
  footerIcon: 'https://i.imgur.com/lsIgFIo.jpeg',
  website: 'https://theapex.gg',
  rulesUrl: 'https://theapex.gg/rules',
  colors: {
    apex: 0xf8c141,
    info: 0xf8c141,
    success: 0x57f287,
    warning: 0xffa347,
    error: 0xe85d04,
    muted: 0x95a5a6
  }
};

function brandFooter() {
  return { text: BRAND.footer, iconURL: BRAND.footerIcon };
}

function createBaseEmbed({ type = 'info', title, description }) {
  return new EmbedBuilder()
    .setColor(BRAND.colors[type] ?? BRAND.colors.info)
    .setTitle(title)
    .setDescription(description ?? '')
    .setFooter(brandFooter())
    .setTimestamp();
}

function responseContent(icon, text) {
  return `${icon} ${text}`;
}

module.exports = {
  BRAND,
  brandFooter,
  createBaseEmbed,
  responseContent
};
