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
- Instead of one `ANTHROPIC_MODEL` for everything, you can map each tier separately with
  `ANTHROPIC_DEFAULT_OPUS_MODEL`, `ANTHROPIC_DEFAULT_SONNET_MODEL`, and
  `ANTHROPIC_DEFAULT_HAIKU_MODEL`.
- Claude Code reads these env vars **once at startup** — restart it after any change.
- For a gateway on another machine, swap in that host (e.g. `http://192.168.0.15:20128`). Keep it on
  a trusted network: the dashboard holds your upstream provider keys.

Upstream reference:
<https://github.com/diegosouzapw/OmniRoute/blob/main/docs/guides/CLAUDE-CODE-CONFIGURATION.md>

## Obsidian

Five ways to wire a vault to an agent. They differ in one thing: **where the agent runs**. Anything
served on `127.0.0.1` is reachable only from the same machine as Obsidian — a cloud session
(claude.ai/code, a container, a phone) cannot see it, no matter how the plugin is configured.

| Method                          | Agent runs        | Obsidian must be open | Read | Write |
| ------------------------------- | ----------------- | --------------------- | ---- | ----- |
| Local REST API + MCP            | Same machine      | Yes                   | ✅   | ✅    |
| Vault folder directly           | Same machine      | No                    | ✅   | ✅    |
| Obsidian Git → GitHub           | Anywhere          | No                    | ✅   | ✅ (via PR) |
| In-app plugin (Copilot, …)      | Inside Obsidian   | Yes                   | ✅   | ✅    |
| `obsidian://` URI               | Same machine      | Yes                   | —    | ✅    |

### 1. Local REST API + MCP — the live connection

[Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api) exposes the running vault
over HTTP and, since v4.0, ships a built-in MCP server on the same port. This is the option that
talks to Obsidian *while it's open* — active note, commands, search, all of it.

Install the plugin, then Settings → Local REST API → copy the API key.

```bash
# Claude Code, on the same machine as Obsidian
claude mcp add --transport http obsidian https://127.0.0.1:27124/mcp/ \
  --header "Authorization: Bearer <api-key>"
```

For Claude Desktop, add the same URL to its MCP config, or use the stdio bridge
[mcp-obsidian](https://github.com/MarkusPfundstein/mcp-obsidian) if the client has no HTTP transport.

Notes:

- HTTPS on `27124` uses a **self-signed certificate**. If the client refuses it, either trust the
  cert (the plugin offers a download) or enable the plain HTTP server and use
  `http://127.0.0.1:27123/mcp/` — loopback only, so the traffic never leaves the machine.
- Endpoints beyond MCP: `/vault/{path}`, `/active/`, `/search/`, `/commands/`, `/tags/`,
  `/open/{path}`. Useful for shell scripts without an MCP client.
- Keep the plugin current — v4.1.3 (June 2026) fixed an authenticated path-traversal bug.

### 2. Point Claude Code at the vault folder

A vault is just markdown on disk. No plugin, no port, no running app:

```bash
cd ~/Documents/MyVault && claude
```

Full read/write, works with Obsidian closed. What it *doesn't* get: the active note, the plugin API,
or Obsidian's own search index. Frontmatter, `[[wikilinks]]`, and Dataview blocks are plain text —
edit them and Obsidian picks the changes up on the next file watch.

### 3. Obsidian Git → GitHub — the only route for cloud sessions

For an agent that isn't on your machine, the vault has to come to it. Install the **Obsidian Git**
community plugin, point it at a private repo, set auto-commit/push on an interval. The vault becomes
an ordinary repo any remote session can clone, read, and open PRs against; pull in Obsidian to apply.

Caveat: pushing a vault to a remote puts every note there. Use a private repo, and `.gitignore`
anything you don't want mirrored (`.obsidian/workspace.json`, plugin caches, `.trash/`).

### 4. Run the model inside Obsidian

Flip the direction — instead of an agent reaching into the vault, put a chat panel in Obsidian and
point it at OmniRoute. [Copilot](https://www.obsidiancopilot.com/en/docs/settings) and Smart Composer
both accept any OpenAI-compatible endpoint:

| Setting  | Value                       |
| -------- | --------------------------- |
| Base URL | `http://localhost:20128/v1` |
| API key  | Dashboard → Endpoints       |
| Model    | `auto`, or a model id       |

Same gateway as everything else above — one set of provider keys, quota-aware fallback, and the
vault never leaves the machine except as prompt content.

### 5. `obsidian://` URI — one-off writes

For scripts and shortcuts that just need to drop something in, no plugin required:

```bash
open "obsidian://new?vault=MyVault&file=Inbox/note&content=captured%20text"
```

`xdg-open` on Linux, `start` on Windows. Write-and-open only — there's no read side.
