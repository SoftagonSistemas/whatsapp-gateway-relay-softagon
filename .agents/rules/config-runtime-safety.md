---
trigger: glob
description: "Enforce configuration isolation, secret hygiene, Docker hardening, and native binary parity."
globs: "src/config/**, .env.example, compose.yaml, Dockerfile, docs/native-and-sandboxes.md, docs/grok-bot.md"
---

# Configuration, Runtime Isolation & Packaging Safety

1. **CWD-Only `.env` Loading:**
   - Never call `dotenvy::dotenv()`, which walks up parent directories and lets a test binary in a subfolder hijack a parent production `.env`/`DATA_DIR` (`conflict=replaced`).
   - Only load `RELAY_ENV_FILE` when explicitly set, or `./.env` in the current working directory.
2. **Secret Handling:**
   - Support both `RELAY_API_KEY` and `RELAY_API_KEY_FILE` (`chmod 600` / Docker secrets) with full placeholder and minimum-length validation.
   - Never log raw API keys, webhook secrets, or `bearer_token` values.
3. **Hardened Container & Portable Binary Parity:**
   - Keep `Dockerfile` builds portable (`GGML_NATIVE=OFF` for `whisper.cpp`, stripped release symbols) and `compose.yaml` hardened (`127.0.0.1` loopback port bind, `read_only: true`, `cap_drop: ALL`, `no-new-privileges:true`).
   - Keep `docs/native-and-sandboxes.md`, `docs/grok-bot.md`, `.env.example`, and `llms.txt` aligned on safe single-instance operation and `RELAY_ENV_FILE` isolation.
