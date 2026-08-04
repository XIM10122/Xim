# Xim

## OmniRoute

[OmniRoute](https://github.com/diegosouzapw/OmniRoute) — a free, MIT-licensed AI gateway: one
OpenAI-compatible endpoint in front of 290+ providers and 500+ models (Claude, GPT, Gemini, Kimi,
DeepSeek, GLM, MiniMax, …), with quota-aware auto-fallback and token compression.

Repo: <https://github.com/diegosouzapw/OmniRoute>

### Run it

Pick one:

```bash
# npm (global)
npm install -g omniroute
omniroute
```

```bash
# Docker
docker run -d --name omniroute --restart unless-stopped --stop-timeout 40 \
  -p 127.0.0.1:20128:20128 -v omniroute-data:/app/data diegosouzapw/omniroute:latest
```

```bash
# From source
git clone https://github.com/diegosouzapw/OmniRoute.git
cd OmniRoute
cp .env.example .env && npm install
PORT=20128 npm run dev
```

Then open the dashboard at <http://localhost:20128>.

### Check that it works

```bash
curl http://localhost:20128/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"auto","messages":[{"role":"user","content":"Hello!"}]}'
```

A fresh install answers with no credentials configured — the keyless free providers (OpenCode Free,
Felo) are pre-wired into the `auto` combo.

### Point a client at it

OmniRoute serves two wire formats on the same port. Which one you use depends on the client, and
the base URLs are **not** interchangeable.

#### OpenAI-compatible clients (Cursor, Cline, Codex, OpenCode, Copilot)

| Setting  | Value                          |
| -------- | ------------------------------ |
| Base URL | `http://localhost:20128/v1`    |
| API key  | Dashboard → Endpoints          |
| Model    | `auto`, or a specific model id |

#### Claude Code

Claude Code speaks the Anthropic Messages API and appends `/v1/messages` to the base URL itself, so
`ANTHROPIC_BASE_URL` must have **no `/v1` suffix**. Including it is the common failure mode — Claude
Code silently bypasses the gateway instead of erroring.

```bash
export ANTHROPIC_BASE_URL=http://localhost:20128   # no /v1
export ANTHROPIC_AUTH_TOKEN=<token from Dashboard → Endpoints>
export ANTHROPIC_MODEL=auto                        # or a specific model id
claude
```

Or let OmniRoute set the environment for you:

```bash
omniroute launch                     # uses the active connection
omniroute launch --profile glm52     # or a named profile
```

Notes:

- `ANTHROPIC_AUTH_TOKEN` is sent as `Authorization: Bearer …`. `ANTHROPIC_API_KEY` is the
  alternative, sent as `x-api-key`; if both are set, `ANTHROPIC_AUTH_TOKEN` wins.
- Instead of one `ANTHROPIC_MODEL` for everything, you can map each tier separately. Claude Code
  routes its own work across tiers — the Haiku tier absorbs a high volume of cheap background calls,
  so pointing it at a flash model matters more for cost than the Opus mapping does:

  ```bash
  export ANTHROPIC_DEFAULT_OPUS_MODEL="glm/glm-5.2"
  export ANTHROPIC_DEFAULT_SONNET_MODEL="kmc/kimi-k2.6"
  export ANTHROPIC_DEFAULT_HAIKU_MODEL="glm/glm-4.7-flash"
  ```

  Leave `ANTHROPIC_MODEL` unset when using per-tier mapping — it pins every tier to one model and
  overrides the split. Confirm the ids exist on your instance before relying on them:

  ```bash
  curl -s http://localhost:20128/v1/models \
    -H "Authorization: Bearer $ANTHROPIC_AUTH_TOKEN" | grep -o '"id":"[^"]*"'
  ```
- Claude Code reads these env vars **once at startup** — restart it after any change.
- For a gateway on another machine, swap in that host (e.g. `http://192.168.0.15:20128`). Keep it on
  a trusted network: the dashboard holds your upstream provider keys.

Upstream reference:
<https://github.com/diegosouzapw/OmniRoute/blob/main/docs/guides/CLAUDE-CODE-CONFIGURATION.md>
