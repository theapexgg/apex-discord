/**
 * One-time: push verified Discord links from verifications.json into website_accounts via API.
 *
 *   WEBSITE_API_URL=https://api.theapex.gg WEBSITE_API_SECRET=... node scripts/migrate-to-website-accounts.js
 */
const path = require('path');
const { readVerifyDb } = require('../utils/verifyDb');
const { syncWebsiteAccount } = require('../services/websiteSync');

async function main() {
  const db = readVerifyDb();
  let ok = 0;
  let skip = 0;
  let fail = 0;

  for (const [discordId, record] of Object.entries(db)) {
    if (!record || record.status !== 'verified' || !record.ign || !record.minecraftUuid) {
      skip += 1;
      continue;
    }
    const synced = await syncWebsiteAccount({
      discordId,
      uuid: record.minecraftUuid,
      ign: record.ign,
    });
    if (synced) ok += 1;
    else fail += 1;
  }

  console.log(JSON.stringify({ ok, skip, fail }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
