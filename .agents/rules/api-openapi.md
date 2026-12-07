---
trigger: glob
description: "Enforce REST API design, read/write symmetry, OpenAPI 3.2.1 error codes, and integration test standards."
globs: "src/api/**, openapi/openapi.yaml, tests/api_tests.rs"
---

# REST API & OpenAPI 3.2.1 Standards

1. **Route Conventions:**
   - Versioned routes live under `/v1/sessions/{session_id}/...` (e.g., `chats`, `chats/read`, `chats/presence`, `chats/archive`, `chats/{chat_jid}/archive`).
   - Support ergonomic aliases like `#[serde(alias = "to")]` on `chat_jid` fields where sibling routes do.
2. **Read/Write Symmetry:**
   - Whenever adding an action that mutates synced or persistent WhatsApp state (e.g., archive, pin, mute, contacts), also persist observed state in SQLite (with a numbered `migrations/00XX_*.sql` file) and expose a `GET` endpoint (and/or field on list responses) so callers and AI agents can verify state before and after mutating.
3. **Complete OpenAPI 3.2.1 Error Responses:**
   - Every protected `/v1/*` route in `openapi/openapi.yaml` must document:
     - `"401"` (missing or invalid Bearer API key)
     - `"400"` (domain validation errors such as empty required string)
     - `"404"` (session or resource not found)
     - `"409"` (session not connected / state conflict, when applicable)
     - `"422"` (missing required JSON field or malformed JSON payload on routes accepting a JSON body)
   - Keep `info.version` and `HealthResponse.properties.version.example` in sync with `Cargo.toml`.
4. **Integration Tests (`tests/api_tests.rs`):**
   - Every new route must have end-to-end tests covering happy paths, error codes (`400`, `404`, `409`), state persistence/reads, and presence of the path + error codes in `GET /openapi.json`.
