# THE APEX — Discord Bot

Discord bot for THE APEX network (`play.theapex.gg`). Built with [discord.js](https://discord.js.org/) v14.

---

## Prerequisites

- Node.js ≥ 18
- A Discord application with a bot token ([Discord Developer Portal](https://discord.com/developers/applications))
- Bot invited to your server with the **bot** and **applications.commands** OAuth2 scopes and the **Administrator** permission (or individually tuned permissions)

---

## Setup

```bash
git clone https://github.com/theapexgg/apex-discord.git
cd apex-discord
npm install
cp .env.example .env
# Fill in .env — see the Environment Variables section below
```

### Registering slash commands

Commands must be pushed to Discord before they appear in the client. Run this once after setup, and again any time you add, rename, or remove a command:

```bash
npm run deploy
```

Set `GUILD_ID` in `.env` for instant guild-scoped registration (recommended during development). Leave it empty for global registration, which takes up to one hour to propagate.

### Running the bot

```bash
npm start          # production
npm run dev        # development — auto-restarts on file changes (Node ≥ 18)
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in every value your features need. The bot will start without optional values but those features will be silently skipped.

| Variable | Required | Description |
|---|---|---|
| `DISCORD_TOKEN` | ✅ | Bot token from the Developer Portal |
| `CLIENT_ID` | ✅ (deploy only) | Application ID — used by `npm run deploy` |
| `GUILD_ID` | Optional | Server ID for guild-scoped command registration |
| `REGISTER_COMMANDS` | Optional | Set to `true` to register commands on bot startup instead of using the deploy script |
| `WELCOME_CHANNEL_ID` | Optional | Channel for join welcome messages |
| `GIVEAWAY_CHANNEL_ID` | Optional | Default channel where giveaway messages are posted |
| `SUGGESTION_CHANNEL_ID` | Optional | Channel where `/suggest` posts suggestions |
| `STRIKES_CHANNEL_ID` | Optional | `#strikes` channel ID for `/strike` (default `1539782929503227964`) |
| `TICKET_STAFF_ROLE_ID` | Optional | Role that can manage tickets |
| `TICKET_CATEGORY_ID` | Optional | Category channel under which ticket channels are created |
| `TICKET_LOG_CHANNEL_ID` | Optional | Channel for ticket activity logs |
| `VERIFIED_ROLE_ID` | Optional | Role granted after a successful IGN verification |
| `VERIFY_STAFF_CHANNEL_ID` | Optional | Channel where pending verifications are sent for staff approval |
| `VERIFY_API_URL` | Optional | Phase 2: base URL of the in-game link API (see Verification below) |
| `VERIFY_API_SECRET` | Optional | Phase 2: shared secret header for the link API |
| `TEBEX_PRIVATE_KEY` | Optional | Tebex store secret — used only by `tebex.js` utility script |

---

## Commands

### Player

| Command | Description |
|---|---|
| `/onboarding` | Quick-start guide for new players |
| `/suggest` | Submit a server improvement idea |
| `/invites` | Check your invite reward progress |
| `/leaderboard` | View the top 10 invite leaderboard |
| `/verify start <ign>` | Start IGN verification to link your Minecraft account |
| `/verify status` | Check your current verification status |
| `/ticket add` | Add a member to the current ticket |
| `/ticket remove` | Remove a member from the current ticket |
| `/ticket info` | Show opener, status, and participants |

### Staff / Admin

| Command | Description |
|---|---|
| `/announce` | Post a branded server announcement |
| `/strike` | Post a strike notice in `#strikes` (player name + team, no Discord ping) |
| `/changelog` | Publish patch notes via a modal popup |
| `/poll` | Create a reaction poll |
| `/tickets` | Post the support ticket panel |
| `/ticket claim` | Claim the current ticket |
| `/ticket rename` | Rename the ticket channel |
| `/ticket close` | Close the ticket (optional reason + transcript) |
| `/ticket transcript` | Download a text transcript |
| `/giveaway` | Start a giveaway |
| `/reroll` | Reroll a giveaway winner by message ID |
| `/addinvites` | Manually add bonus invites to a user |
| `/syncinvites` | Recalculate invite totals from Discord's invite uses |
| `/verify unlink` | Remove a user's IGN verification |

---

## Project Structure

```
apex-discordbot/
├── commands/          Slash command definitions
├── events/            Discord event handlers (ready, interactionCreate, …)
├── handlers/          Business logic (tickets, giveaways, suggestions, verify)
├── services/          External API clients (linkApi.js for Phase 2 verify)
├── utils/             JSON database helpers and shared UI utilities
├── data/              Runtime JSON databases (git-ignored)
├── scripts/
│   └── deploy-commands.js  One-shot command registration script
└── index.js           Entry point — loads commands/events and logs in
```

---

## IGN Verification

The `/verify` system links a player's Discord account to their Minecraft IGN and grants them the configured `VERIFIED_ROLE_ID`.

### Phase 1 — Staff approval (default)

No Minecraft-side changes needed.

1. Player runs `/verify start <ign>`.
2. Bot posts a verification request with **Approve / Deny** buttons to `VERIFY_STAFF_CHANNEL_ID`.
3. Staff reviews (cross-reference with the in-game player list) and clicks the appropriate button.
4. On approval the bot grants the role, optionally sets the member's nickname to their IGN, and DMs the player.

### Phase 2 — In-game code challenge (requires a plugin)

When both `VERIFY_API_URL` and `VERIFY_API_SECRET` are set the bot switches to a cryptographic proof flow automatically:

1. Player runs `/verify start <ign>` — the bot calls `POST /links` on your link API and returns a short code.
2. Player joins the Minecraft server and runs `/discord <code>`.
3. The plugin calls `POST /links/<code>/confirm` with the player's UUID and IGN.
4. The bot polls the API every 10 s, and on confirmation grants the role automatically.

#### Plugin HTTP contract

Your plugin must expose these endpoints (internal network only — protect with an IP allowlist or VPN):

```
POST /links
  Body: { "discordId": "..." }
  Response 201: { "code": "ABCD1234", "expiresAt": <unix ms> }

POST /links/:code/confirm
  Body: { "minecraftUuid": "...", "ign": "..." }
  Response 200: { "discordId": "..." }

GET  /links?discordId=...
  Response 200: { "status": "confirmed", "minecraftUuid": "...", "ign": "..." }
              | { "status": "pending" }
              | 404
```

All requests from the bot carry the header `X-Api-Secret: <VERIFY_API_SECRET>`. Reject anything that does not match.

---

## Security Notes

- **Never commit `.env`** or any file containing real tokens or keys. The `.gitignore` already excludes `.env` and `data/*.json`.
- **`tebex.js`** is a standalone utility script — it reads the key from `TEBEX_PRIVATE_KEY` in `.env`. Do not import it from the main bot.
- If a secret has ever been committed in plain text, rotate it immediately in the relevant dashboard even after removing it from git history.
- The Phase 2 link API must not be publicly reachable. Restrict it to your server's private network or use a VPN/firewall allowlist.
