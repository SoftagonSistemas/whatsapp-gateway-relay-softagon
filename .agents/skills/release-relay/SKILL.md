---
name: release-relay
description: >-
  End-to-end release runbook for Softagon Relay. Use whenever preparing, auditing,
  bumping, tagging, or publishing a new version to GitHub Releases (native binaries)
  and Docker Hub.
---

# Softagon Relay Release Runbook

Follow these steps in order before tagging or publishing any release (`vX.Y.Z`).

## 1. Pre-Release Independent Audit
Invoke the `release-auditor` custom subagent with the current `git diff` / changed files and resolve any findings (API read/write symmetry, OpenAPI `401`/`400`/`404`/`409`/`422` responses, `llms.txt`, `docs/grok-bot.md`, `integrations/grok-bot/TEMPLATE.md`, `scripts/e2e-live.py`, Console i18n, and operational safety).

## 2. Version Bump & Documentation Checklist
Update the version from `X.Y.(Z-1)` to `X.Y.Z` across **every** release file:
- `Cargo.toml` (`version = "X.Y.Z"`) — `Cargo.lock` updates on the next `cargo` build/test
- `console/package.json` (`"version": "X.Y.Z"`)
- `Dockerfile` (`ARG VERSION=X.Y.Z`)
- `compose.yaml` (`image: softagon/relay:X.Y.Z`)
- `openapi/openapi.yaml` (`info.version` and `HealthResponse.properties.version.example`)
- `CHANGELOG.md` (add `## [X.Y.Z] — YYYY-MM-DD`)
- `docs/dockerhub.md` (update `compose` snippet, `latest` description, and add `X.Y.Z` tag row)
- All 10 `docs/<locale>/README.md` (`pt-BR`, `en`, `es`, `fr`, `id`, `bew`, `su`, `jv`, `bbc`, `ms`)
- Verify agent/integration docs reflect any new features: `README.md`, `llms.txt`, `docs/native-and-sandboxes.md`, `docs/grok-bot.md`, `integrations/grok-bot/TEMPLATE.md`, and `scripts/e2e-live.py`.

## 3. Local Verification Gate (All Must Pass)
```bash
node scripts/check-i18n-docs.mjs
python3 -m py_compile scripts/e2e-live.py
(cd console && npm run build)
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## 4. Two-Stage Release — Never Push Directly to `:latest` Untested

### Stage A — Build Candidate, Hardened Smoke Test & Live E2E
Build the candidate Docker image and validate it locally **before** pushing stable tags or `:latest`:
```bash
REV=$(git rev-parse --short HEAD)
CREATED=$(date -u +%Y-%m-%dT%H:%M:%SZ)
docker build \
  --build-arg VERSION=X.Y.Z \
  --build-arg REVISION="$REV" \
  --build-arg CREATED="$CREATED" \
  -t softagon/relay:X.Y.Z-rc.1 .

# Hardened container smoke test (--read-only, --cap-drop ALL, REST + Console + OpenAPI + MCP)
./scripts/smoke-test.sh softagon/relay:X.Y.Z-rc.1 X.Y.Z
```
For any release touching WhatsApp protocol, `whatsapp-rust`, SQLite migrations, or new chat/message actions:
1. Optionally publish `softagon/relay:X.Y.Z-rc.1` (and `:rc`) to test on a staging host/sandbox **without moving `:latest`**.
2. Run `scripts/e2e-live.py` against a real connected staging WhatsApp session (isolated via its own `RELAY_ENV_FILE`, `DATA_DIR`, and ports) and confirm 100% pass.

### Stage B — Promote Stable Release (`main`, `vX.Y.Z`, Docker `:latest`)
Only after Stage A is 100% green, stage intentional files explicitly (exclude `console/tsconfig.tsbuildinfo`, `scripts/__pycache__/`, `.env`, and untracked local handoff directories), commit, tag, and push (**never use `--no-verify`**):
```bash
git commit -m "release: vX.Y.Z — <concise summary>"
git tag -a vX.Y.Z -m "Release vX.Y.Z — <concise summary>"
git push origin main
git push origin vX.Y.Z
```
Pushing `vX.Y.Z` triggers `.github/workflows/ci.yml` (including `docker-smoke`) and `.github/workflows/release-binaries.yml` (`linux-x86_64` + `linux-arm64` `.tar.gz` + `.sha256` assets).

Then promote the exact verified candidate image to stable Docker Hub tags:
```bash
docker tag softagon/relay:X.Y.Z-rc.1 softagon/relay:X.Y.Z
docker tag softagon/relay:X.Y.Z-rc.1 softagon/relay:X.Y
docker tag softagon/relay:X.Y.Z-rc.1 softagon/relay:latest
docker push softagon/relay:X.Y.Z
docker push softagon/relay:X.Y
docker push softagon/relay:latest
```

## 5. Post-Publish Verification
Check `gh run list --limit 5` to confirm `CI` (`check` + `docker-smoke`) passed on both `main` and `vX.Y.Z`, and confirm `Release Native Binaries` is running or completed cleanly.
