/**
 * Phase 2 link API client.
 *
 * This module is only used when VERIFY_API_URL and VERIFY_API_SECRET are
 * configured. The bot calls these endpoints; your Minecraft plugin (or a small
 * standalone service) must implement the matching server side.
 *
 * Plugin HTTP contract:
 *   POST /links               { discordId }  → 201  { code, expiresAt }
 *   POST /links/:code/confirm { minecraftUuid, ign }  → 200  { discordId }
 *   GET  /links?discordId=... → 200  { status, minecraftUuid, ign }
 *                              status: "pending" | "confirmed"
 *                             → 404  (no record)
 *
 * All requests from this bot carry the header:
 *   X-Api-Secret: <VERIFY_API_SECRET>
 * Reject any request that does not present the correct secret.
 */
const https = require('https');
const http = require('http');

const BASE_URL = process.env.VERIFY_API_URL;
const SECRET = process.env.VERIFY_API_SECRET;

function request(method, urlPath, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, BASE_URL);
    const isHttps = url.protocol === 'https:';
    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Secret': SECRET
      }
    };

    const payload = body ? JSON.stringify(body) : null;
    if (payload) options.headers['Content-Length'] = Buffer.byteLength(payload);

    const lib = isHttps ? https : http;
    const req = lib.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode === 404) return resolve(null);
        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error(`Invalid JSON from link API (${res.statusCode})`));
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

/**
 * Create a pending link. Returns { code, expiresAt } on success.
 */
async function createLink(discordId) {
  const result = await request('POST', '/links', { discordId });
  if (!result?.code) throw new Error('Link API did not return a code');
  return { code: result.code, expiresAt: result.expiresAt };
}

/**
 * Poll for confirmation status. Returns null (not found/pending) or
 * { status, minecraftUuid, ign } when confirmed.
 */
async function checkLink(discordId) {
  return request('GET', `/links?discordId=${encodeURIComponent(discordId)}`);
}

module.exports = { createLink, checkLink };
