#!/bin/sh
# Wall screen: opens Corridor Pulse full screen in wall mode, which cycles the dashboard, Global Watch (globe and tour)
# and the civic guide. Change SITE_URL in pi/.env if the site moves.
DIR="$(cd "$(dirname "$0")" && pwd)"
[ -f "$DIR/.env" ] && . "$DIR/.env"
SITE="${SITE_URL:-https://roidswarroom.netlify.app}"
BROWSER="$(command -v chromium-browser || command -v chromium)"
xset s off 2>/dev/null; xset -dpms 2>/dev/null; xset s noblank 2>/dev/null
exec "$BROWSER" --kiosk --noerrdialogs --disable-infobars --check-for-update-interval=31536000 --overscroll-history-navigation=0 "$SITE/?wall"
