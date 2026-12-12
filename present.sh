#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PORT="${1:-8099}"
echo "Starting Knjigice muShenzhen Demo at http://127.0.0.1:${PORT}/"
echo "Controls: ← / → slides · Space play/pause reel · N presenter notes · F fullscreen"
(sleep 1 && (xdg-open "http://127.0.0.1:${PORT}/" 2>/dev/null || open "http://127.0.0.1:${PORT}/" 2>/dev/null || true)) &
exec python3 -m http.server "${PORT}" --bind 127.0.0.1
