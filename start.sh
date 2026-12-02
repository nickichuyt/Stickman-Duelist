#!/usr/bin/env bash
# Startet Stickman Duelist: LAN-Server (falls noch nicht aktiv) + Browser.
DIR="$(cd "$(dirname "$0")" && pwd)"; PORT=8765
if ! curl -s -o /dev/null "http://localhost:$PORT/"; then
  nohup python3 "$DIR/server.py" $PORT > /tmp/stickman-duelist-server.log 2>&1 &
  for i in $(seq 1 20); do curl -s -o /dev/null "http://localhost:$PORT/" && break; sleep 0.2; done
fi
xdg-open "http://localhost:$PORT/" >/dev/null 2>&1 &
