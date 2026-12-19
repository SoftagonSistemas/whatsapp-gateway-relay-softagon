# Softagon Relay

> Open-source, self-hosted WhatsApp Web gateway, embedded 10-language Web Console, offline Whisper voice-note transcription, and native local MCP Server (30 tools) in a single Rust binary or ~55 MB Docker container.

- Version: v{{relayVersion}}
- License: Apache-2.0
- Site: {{siteUrl}}
- Agent Install Skill (`SKILL.md`): {{siteUrl}}/skill.md
- Agent Skills Index (RFC v0.2.0): {{siteUrl}}/.well-known/agent-skills/index.json
- MCP Server Card (SEP-2127): {{siteUrl}}/.well-known/mcp/server-card.json
- Markdown Negotiation: send `Accept: text/markdown` to `{{siteUrl}}/`
- Full Reference (single file for AI agents): {{siteUrl}}/llms-full.txt
- Repository (GitHub): {{repoUrl}}
- Releases (linux-x86_64 & linux-arm64 + SHA-256): {{releasesUrl}}
- Docker Hub: https://hub.docker.com/r/softagon/relay (`{{dockerImage}}`)
- Issues & Feature Requests: {{repoUrl}}/issues
- Grok Bot Directory: {{grokDirectoryUrl}}
- Grok Bot 1-Click Import: {{grokImportUrl}}
- Upstream WhatsApp Library: https://github.com/oxidezap/whatsapp-rust

## Copy-Paste AI Install Summary

Give your AI agent (Claude Code, Cursor, Codex, Grok Bot, Muse, Antigravity) the link to {{siteUrl}}, {{siteUrl}}/index.md, or {{siteUrl}}/llms-full.txt and ask it to install Softagon Relay.

### Safe Defaults
- Bind HTTP (`8080`) and MCP Streamable HTTP (`8091`) to `127.0.0.1`.
- Generate a random 256-bit API key into a `chmod 600` file and pass `RELAY_API_KEY_FILE`. Never print secrets to chat or logs.
- Always pass an explicit `RELAY_ENV_FILE` so test instances never load a parent `.env` and hijack a live WhatsApp session (`conflict=replaced`).
- Keep `MCP_ALLOW_DESTRUCTIVE=false` unless explicitly authorized.
- Verify `sha256sum -c` on downloaded native Linux binaries (`linux-x86_64` or `linux-arm64`).
- Pair WhatsApp via zero-login `/pair/{token}` (auto-renewing QR up to 10 minutes) or 8-character phone code (`request_pair_code`).

## Measured Footprint (8-Hour Production Soak Test)
- Compressed Docker image (`linux/amd64`): ~55 MB
- Boot / idle (0 sessions): ~4–5 MiB RAM
- Steady-state (1 active session): 31.7–32.1 MiB RAM (0 leaks, 0 errors)
- Peak during Whisper `base` transcription: 286.4 MiB RAM (auto-unloaded after 180s idle)
- Average CPU: 0.04%–0.19%
- Signed webhooks delivered: 1,083 (0 failures)
- `@lid` -> phone resolution: 100% (127/127 human chats)
- Offline Whisper `base` CPU speed: up to 4.5x faster than real-time

## Canonical Links
- [Full Site (Markdown)]({{siteUrl}}/index.md)
- [Full AI Context (llms-full.txt)]({{siteUrl}}/llms-full.txt)
- [Docker Hub (softagon/relay)](https://hub.docker.com/r/softagon/relay)
- [GitHub README]({{repoUrl}}/blob/main/README.md)
- [Hardened compose.yaml]({{repoUrl}}/blob/main/compose.yaml)
- [Native Binary & AI Sandboxes Guide]({{repoUrl}}/blob/main/docs/native-and-sandboxes.md)
- [Grok Bot Integration Guide]({{repoUrl}}/blob/main/docs/grok-bot.md)
- [Grok Bot Template Blueprint]({{repoUrl}}/blob/main/integrations/grok-bot/TEMPLATE.md)
- [OpenAPI 3.2.1 Spec]({{repoUrl}}/blob/main/openapi/openapi.yaml)
- [Changelog]({{repoUrl}}/blob/main/CHANGELOG.md)
- [Security Policy]({{repoUrl}}/blob/main/SECURITY.md)
- [Contributing]({{repoUrl}}/blob/main/CONTRIBUTING.md)
- [Built with Astro & Fellow Framework](https://fellow.run)
