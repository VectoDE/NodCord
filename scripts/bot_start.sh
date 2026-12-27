# The bot runs inside the single NodCord process (src/server.ts starts
# API, web client and bot together), so this starts the whole process.
# Requires a production build first: npm run build
pm2 start dist/src/server.js --name "nodcord" --node-args="--import ./scripts/register-alias-loader.mjs"
