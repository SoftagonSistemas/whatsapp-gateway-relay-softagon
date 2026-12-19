# Softagon Relay — WhatsApp Gateway for Apps & AI Agents

**Connect your apps and local AI agents to WhatsApp without Chromium, Node.js, PostgreSQL, Redis, or external transcription APIs.**

- **Version:** v{{relayVersion}} (Apache-2.0)
- **Site:** {{siteUrl}}
- **Repository:** {{repoUrl}}
- **Docker Hub:** `{{dockerImage}}`
- **Native Binaries:** {{releasesUrl}} (`linux-x86_64`, `linux-arm64`, SHA-256 verified)
- **Grok Bot Template:** {{grokDirectoryUrl}} (1-Click Import: {{grokImportUrl}})

## 100% Feature Parity (Docker & Native Binary)
Both distributions ship the exact same Rust executable with:
- Offline `whisper.cpp` voice-note transcription (`symphonia` + `rubato`, no FFmpeg)
- Embedded 10-language Raycast-style Web Console (`/console`, WebMCP-ready)
- Embedded SQLite (WAL) with dual-DB hot backup (`relay.db` + `whatsapp-sessions.db`)
- Versioned `/v1` HTTP REST API + OpenAPI 3.2.1 (`/openapi.json`, `/openapi.yaml`, `/docs`)
- Signed HMAC-SHA256 webhooks (12 events, persistent outbox, exponential backoff + jitter)
- Local or S3-compatible media storage (AWS S3, Cloudflare R2, MinIO)
- Native local MCP Server (`rmcp`) with 30 tools over STDIO and Streamable HTTP

## Quick Start — Docker One-Liner
```bash
KEY="$(openssl rand -hex 32)" && echo "RELAY_API_KEY=$KEY" && docker run -d --name softagon-relay --restart unless-stopped -p 127.0.0.1:8080:8080 -v relay-data:/data -e RELAY_API_KEY="$KEY" softagon/relay:latest
```

## Copy-Paste AI Install Prompt (Universal Safe Default)
Paste this into Claude Code, Cursor, Codex, Grok Bot, Muse, or Antigravity:

> Install Softagon Relay ({{repoUrl}}) in a clean, isolated directory using safe defaults:
> 1. Detect whether Docker is available or if this is a rootless/AI sandbox Linux host.
>    - With Docker: run `softagon/relay:latest` bound to `127.0.0.1:8080:8080` (and optionally `127.0.0.1:8091:8091` with `MCP_HTTP_ENABLED=true MCP_HTTP_HOST=0.0.0.0 MCP_ALLOW_CONTAINER_BIND=true`) with persistent volume `relay-data:/data`.
>    - Without Docker: download the latest `linux-x86_64` or `linux-arm64` release tarball + `.sha256` from GitHub Releases into a persistent directory (`$HOME/workspace/softagon-relay`), verify with `sha256sum -c`, and configure `RELAY_API_KEY_FILE` (`chmod 600`) plus explicit `RELAY_ENV_FILE`.
> 2. Never print, echo, or commit `RELAY_API_KEY` or `.env` contents.
> 3. Keep `MCP_ALLOW_DESTRUCTIVE=false` and `APP_HOST=127.0.0.1`.
> 4. Verify `GET http://127.0.0.1:8080/v1/health` returns `200`.
> 5. Create a WhatsApp session and generate a zero-login pairing link (`POST /v1/sessions/{id}/pair-link`) or 8-character phone code (`POST /v1/sessions/{id}/pair-code`) so I can pair my phone safely.

## 10 Embedded Console Languages
Português (BR) · English · Español · Français · Bahasa Indonesia · Basa Betawi · Basa Sunda · Basa Jawa · Hata Batak Toba · Bahasa Melayu

## Disclaimer
Softagon Relay is an independent, unofficial open-source project built on `whatsapp-rust` and is not affiliated with, authorized by, or endorsed by Meta or WhatsApp.

*Built with [Astro](https://astro.build) and [Fellow Framework](https://fellow.run).*
