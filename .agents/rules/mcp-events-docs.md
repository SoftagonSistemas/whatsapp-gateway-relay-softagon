---
trigger: glob
description: "Enforce strict source-of-truth parity for MCP tools, webhook events, 10-locale Console/docs, agent docs, and E2E checks."
globs: "src/mcp/**, src/core/events/**, console/src/views/EventsView.vue, console/src/views/McpReferenceView.vue, console/src/views/ApiReferenceView.vue, console/src/i18n/*.json, scripts/e2e-live.py"
---

# MCP Tools, Webhook Events & Multi-Language Parity

The authoritative sources of truth are `src/mcp/server.rs` (`#[tool(...)]`) and `src/core/events/mod.rs` (`ALL_EVENT_TYPES`). `scripts/check-i18n-docs.mjs` enforces these counts in `.githooks/pre-push` and CI.

## When Adding or Renaming an MCP Tool
Update **all** of the following in the same change:
1. `src/mcp/server.rs` — tool handler (wrapped in `audit_and_wrap`), input struct with `JsonSchema` doc comments, and server instructions string.
2. `console/src/views/McpReferenceView.vue` — tool catalog entry with group, safety badge, parameters, and example payload.
3. `console/src/views/ApiReferenceView.vue` — `MCP (<N>)` sidebar pill count.
4. All 10 `console/src/i18n/*.json` (`pt-BR`, `en`, `es`, `fr`, `id`, `bew`, `su`, `jv`, `bbc`, `ms`) — update `home.mcpSub`, `session.mcpSub`, `mcpReference.subtitle`, and `mcpReference.badge`.
5. `README.md`, `llms.txt`, `docs/native-and-sandboxes.md`, `docs/dockerhub.md`, and all 10 `docs/<locale>/README.md` guides.
6. `docs/grok-bot.md` and `integrations/grok-bot/TEMPLATE.md` when relevant for AI agent workflows.
7. `scripts/e2e-live.py` — update `len(tools) == <N>` and add a safe round-trip E2E assertion (leaving live accounts unchanged), plus `tests/mcp_tests.rs`.

## When Adding a Webhook Event Type
1. Add to `ALL_EVENT_TYPES` in `src/core/events/mod.rs`.
2. Persist state on `from_full_sync` events when relevant, but **never** emit webhook deliveries during WhatsApp `from_full_sync` history replays (prevents initial-pairing webhook floods).
3. Update `console/src/views/EventsView.vue` (`ALL_EVENTS`), all 10 `console/src/i18n/*.json` (`events.evDesc.<event_with_underscores>`), both webhook event enums in `openapi/openapi.yaml`, `README.md`, `llms.txt`, and all 10 `docs/<locale>/README.md` guides.
4. Rebuild the embedded Web Console (`cd console && npm run build`) and run `node scripts/check-i18n-docs.mjs`.
