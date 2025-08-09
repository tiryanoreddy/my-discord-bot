# Discord XP Bot — Railway-ready package

## Overview
Ready-to-deploy Discord bot (TypeScript + discord.js v14) with:
- XP & Level system (text-message based)
- /leaderboard, /rank, /addxp, /setxp
- Moderation: /clear, /kick, /ban, /mute, /warn
- Welcome system locked to a fixed #welcome channel with neon-tech GIF banner (bundled)
- Auto assignment of "New Member" role
- Verification command /verify and /setwelcome
- Persistent JSON storage (settings, xp, verification)

## Quick deploy on Railway (iOS browser)
1. Create a GitHub repo and upload this project, or upload ZIP to Railway.
2. In Railway, create a new project -> Deploy from GitHub (or from ZIP).
3. In Project Settings -> Variables, add:
   - DISCORD_TOKEN
   - CLIENT_ID
   - GUILD_ID
   - WELCOME_CHANNEL_ID
4. Deploy. Railway will run `npm install` and `npm run build` then start.
5. Run `npm run register-commands` once (you can run this from Railway shell) to register slash commands to your guild.

## Local run (when you have a PC)
- Copy `.env.example` to `.env` and fill in values
- npm install
- npm run build
- npm run register-commands
- npm start

## Notes
- Do NOT commit your real .env to public repos.
- Replace the bundled `assets/banner.gif` if you want a different animation.
