require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { Client, GatewayIntentBits } = require('discord.js');
const { buildSupportCenterEmbed, buildTicketCategoryRow } = require('../utils/ticketPanel');

const MESSAGE_ID = '1514977305951473756';
const CHANNEL_ID =
  process.env.TICKET_PANEL_CHANNEL_ID ||
  process.env.HELP_CHANNEL_ID ||
  '1450236356357001458';

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', async () => {
  try {
    const channel = await client.channels.fetch(String(CHANNEL_ID).trim());
    const msg = await channel.messages.fetch(MESSAGE_ID);
    await msg.edit({
      embeds: [buildSupportCenterEmbed()],
      components: [buildTicketCategoryRow()]
    });
    console.log('PANEL_UPDATED', MESSAGE_ID);
  } catch (e) {
    console.error('PANEL_UPDATE_FAILED', e.message);
    process.exitCode = 1;
  } finally {
    client.destroy();
  }
});

client.login(process.env.DISCORD_TOKEN);
