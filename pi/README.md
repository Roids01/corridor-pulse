# Corridor Pulse on a Raspberry Pi

Two jobs for a Raspberry Pi 4: stream live ships around the clock (instead of an 18-second sample every 15 minutes),
and run a wall screen.

## 1. Get the code

```sh
sudo apt update && sudo apt install -y git nodejs npm chromium-browser
git clone https://github.com/Roids01/corridor-pulse.git ~/corridor-pulse
cd ~/corridor-pulse && npm ci --omit=dev
```

The repository is private, so `git clone` asks you to sign in to GitHub (a personal access token works as the password).
Node 20 or newer is needed; `node -v` shows the version. If it's older, install Node 22 from nodesource.com.

## 2. Live ships

1. Make a long random token: `openssl rand -hex 24`
2. In Netlify (Corridor Pulse project → Environment variables) add `INGEST_TOKEN` with that value, then redeploy.
3. On the Pi: `cp pi/.env.example pi/.env` and fill in your Open Waters token (free at [openwaters.io/ais/token](https://openwaters.io/ais/token/)) and the same `INGEST_TOKEN`.
4. Try it: `node pi/ais-stream.mjs`. Every minute it prints how many ships it posted and `-> 200`.
5. Keep it running after reboots:

```sh
sudo cp pi/corridor-ais.service /etc/systemd/system/
sudo systemctl enable --now corridor-ais
journalctl -u corridor-ais -f    # watch it
```

(If your username isn't `pi`, change `User=` and the paths in the service file.) While the Pi is posting, Netlify's
15-minute sampler steps aside; if the Pi goes quiet for five minutes, the sampler takes over again.

## 3. Wall screen

`pi/kiosk.sh` opens the site full screen in wall mode, which cycles the dashboard, Global Watch (globe and tour) and the
civic guide. To start it when the Pi's desktop starts:

```sh
mkdir -p ~/.config/autostart
printf '[Desktop Entry]\nType=Application\nName=Corridor Pulse\nExec=%s/corridor-pulse/pi/kiosk.sh\n' "$HOME" > ~/.config/autostart/corridor-pulse.desktop
```

On any computer, `/?wall` does the same thing in a browser; press Esc or W to leave wall mode.

## Updating

```sh
cd ~/corridor-pulse && git pull && npm ci --omit=dev && sudo systemctl restart corridor-ais
```
