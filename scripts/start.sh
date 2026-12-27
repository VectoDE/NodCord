# Start NodCord with PM2 (single process: API, web client and bot).
# Requires a production build first: npm run build
pm2 start dist/src/server.js --name "nodcord" --node-args="--import ./scripts/register-alias-loader.mjs"
