#!/bin/bash
# SessionStart hook: install and launch the OmniRoute AI gateway automatically.
# Runs in async mode so session startup isn't blocked by the ~2 min first install.
set -uo pipefail

# Tell Claude Code to run this in the background.
echo '{"async": true, "asyncTimeout": 600000}'

PORT="${OMNIROUTE_PORT:-20128}"
LOG="/tmp/omniroute.log"

# Already serving on the port? Nothing to do (idempotent).
if curl -s -o /dev/null -m 3 "http://localhost:${PORT}/" 2>/dev/null; then
  echo "omniroute already running on :${PORT}" >> "$LOG"
  exit 0
fi

# Install globally if the binary isn't present yet.
if ! command -v omniroute >/dev/null 2>&1; then
  npm install -g omniroute >> "$LOG" 2>&1
fi

BIN="$(command -v omniroute || true)"
if [ -z "$BIN" ]; then
  echo "omniroute install failed; see $LOG" >> "$LOG"
  exit 0
fi

# Launch detached so the gateway outlives this hook process.
PORT="$PORT" nohup "$BIN" >> "$LOG" 2>&1 &
disown 2>/dev/null || true

# Give it a moment and report where it landed.
for _ in $(seq 1 30); do
  if curl -s -o /dev/null -m 3 "http://localhost:${PORT}/" 2>/dev/null; then
    echo "omniroute up on http://localhost:${PORT} (API http://localhost:${PORT}/v1)" >> "$LOG"
    break
  fi
  sleep 1
done
exit 0
