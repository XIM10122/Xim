#!/bin/bash
# Installs graphify so the /graphify skill is available in Claude Code on the web.
# Remote containers are ephemeral, so this has to re-run on every session start.
set -euo pipefail

# Local machines keep their own install; only the throwaway containers need this.
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

# uv drops tool shims in ~/.local/bin, which isn't always on PATH yet.
export PATH="$HOME/.local/bin:$PATH"

# A failed install should never stop the session from starting, so every step
# below degrades to a warning instead of a non-zero exit.
if ! command -v uv >/dev/null 2>&1; then
  echo "session-start: uv not found, skipping graphify install" >&2
  exit 0
fi

# The PyPI package is graphifyy (double-y); the command it installs is graphify.
if ! command -v graphify >/dev/null 2>&1; then
  if ! uv tool install graphifyy; then
    echo "session-start: graphify install failed, continuing without it" >&2
    exit 0
  fi
fi

# Copies SKILL.md into ~/.claude/skills/graphify. Safe to re-run.
graphify install --platform claude || \
  echo "session-start: could not register the graphify skill" >&2

# Let the rest of the session find the shim. SessionStart also fires on resume,
# clear and compact, so only append the line if it isn't already there.
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  path_line='export PATH="$HOME/.local/bin:$PATH"'
  if ! grep -qxF "$path_line" "$CLAUDE_ENV_FILE" 2>/dev/null; then
    echo "$path_line" >> "$CLAUDE_ENV_FILE"
  fi
fi
