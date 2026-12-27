# The bot runs inside the single NodCord process, so this restarts the
# whole process (API, web client and bot).
pm2 restart "nodcord"
