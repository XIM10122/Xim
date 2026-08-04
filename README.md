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

Any OpenAI-compatible client (Claude Code, Cursor, Cline, Codex, OpenCode, Copilot):

| Setting  | Value                          |
| -------- | ------------------------------ |
| Base URL | `http://localhost:20128/v1`    |
| API key  | Dashboard → Endpoints          |
| Model    | `auto`, or a specific model id |
