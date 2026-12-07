# Softagon Relay — Project Invariants

Open-source, self-hosted WhatsApp Web HTTP gateway (`Rust` + `Axum` + `SQLite WAL` + `whatsapp-rust`), embedded 10-language Web Console (`Vue 3` + `Vite` + `rust-embed`), offline `whisper.cpp` transcription, and native local MCP Server (`rmcp`).

## Non-Negotiable Invariants

1. **Zero Secret / PII Leakage:** Never print, echo, or commit `RELAY_API_KEY`, `.env` contents, phone numbers, or personal contact names. Use generic synthetic samples in tests, docs, and i18n catalogs.
2. **Environment Isolation:** Never use parent-directory `.env` traversal (`dotenvy::dotenv()`). Load only explicit `RELAY_ENV_FILE` or `./.env` in the current working directory so test copies cannot hijack a live WhatsApp session (`conflict=replaced`).
3. **100% Docker & Native Binary Parity:** Keep Docker images and `linux-x86_64`/`linux-arm64` native binaries identical in capabilities (`--features whisper`, `GGML_NATIVE=OFF`, embedded 10-language Console, SQLite WAL, all MCP tools).
4. **Loopback & Safe Defaults:** Bind local/sandbox HTTP and MCP servers to `127.0.0.1` by default; keep destructive MCP tools (`logout_session`, `delete_session`) blocked unless `MCP_ALLOW_DESTRUCTIVE=true` and `confirm: true`.
5. **Never Bypass Quality Gates:** Never pass `--no-verify` to `git commit` or `git push`. Always keep `scripts/check-i18n-docs.mjs`, `console` build, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test` green.
6. **Independent Pre-Release Audit:** Before tagging or publishing a release, activate the `release-relay` skill and invoke the `release-auditor` custom subagent to perform a clean-context audit of code, OpenAPI, Console, E2E, and multi-language docs.
7. **Clean Staging:** Never commit `console/tsconfig.tsbuildinfo`, `scripts/__pycache__/`, `.env`, or untracked local handoff directories.

## Domain Rules & Runbooks
- Modular `glob`-triggered rules live in `.agents/rules/` (`api-openapi.md`, `mcp-events-docs.md`, `config-runtime-safety.md`).
- Release procedure lives in `.agents/skills/release-relay/SKILL.md`.
- Lifecycle safety & parity gates live in `.agents/hooks.json`.
- Independent release reviewer lives in `.agents/agents/release-auditor.md`.
