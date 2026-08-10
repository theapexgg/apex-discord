/**
 * Sync a Discord↔Minecraft link into apex-api website_accounts.
 * Call after a successful /verify (staff or API flow).
 */
async function syncWebsiteAccount({ discordId, uuid, ign }) {
  const base = (process.env.WEBSITE_API_URL || process.env.VERIFY_API_URL || '').replace(/\/$/, '');
  const secret = process.env.WEBSITE_API_SECRET || process.env.INTERNAL_API_SECRET || process.env.VERIFY_API_SECRET;
  if (!base || !secret || !discordId || !uuid || !ign) return false;

  try {
    const res = await fetch(`${base}/api/internal/discord-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Secret': secret,
      },
      body: JSON.stringify({ discordId, uuid, ign }),
    });
    return res.ok;
  } catch (err) {
    console.error('[websiteSync] Failed:', err.message);
    return false;
  }
}

module.exports = { syncWebsiteAccount };
