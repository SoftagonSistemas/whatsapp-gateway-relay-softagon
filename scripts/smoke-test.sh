#!/usr/bin/env bash
set -euo pipefail

# End-to-end hardened Docker container smoke test for Softagon Relay.
# Usage: ./scripts/smoke-test.sh [image_tag] [expected_version] [expected_mcp_tools]
# Runs the container with production hardening (`--read-only`, `--cap-drop ALL`,
# `no-new-privileges`) on ephemeral loopback ports and verifies:
#   - GET /v1/health (status + version)
#   - GET /console/ (embedded Web Console)
#   - GET /v1/sessions (401 without auth, 200 with Bearer auth)
#   - GET /openapi.json (valid JSON + archive endpoints)
#   - POST /mcp Streamable HTTP (initialize + tools/list exact count + archive_chat)

IMAGE="${1:-softagon/relay:latest}"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

EXPECTED_VERSION="${2:-$(grep -m1 '^version = ' "$REPO_ROOT/Cargo.toml" | sed -E 's/version = "([^"]+)"/\1/')}"
EXPECTED_MCP_TOOLS="${3:-$(grep -c '#\[tool(' "$REPO_ROOT/src/mcp/server.rs")}"

read -r HTTP_PORT MCP_PORT < <(python3 - <<'PY'
import socket
def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p
print(free_port(), free_port())
PY
)

API_KEY="$(openssl rand -hex 32)"
CNAME="softagon-relay-smoke-$$"

cleanup() {
  docker rm -f "$CNAME" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "[smoke-test] Starting $IMAGE on 127.0.0.1:$HTTP_PORT (MCP 127.0.0.1:$MCP_PORT)..."
docker run -d \
  --name "$CNAME" \
  --read-only \
  --cap-drop ALL \
  --security-opt no-new-privileges:true \
  --tmpfs /tmp:size=128m,noexec,nosuid \
  --tmpfs /data:size=128m,uid=10001,gid=10001 \
  -p "127.0.0.1:${HTTP_PORT}:8080" \
  -p "127.0.0.1:${MCP_PORT}:8091" \
  -e "RELAY_API_KEY=${API_KEY}" \
  -e "TRANSCRIPTION_ENABLED=false" \
  -e "MCP_HTTP_ENABLED=true" \
  -e "MCP_HTTP_HOST=0.0.0.0" \
  -e "MCP_HTTP_PORT=8091" \
  -e "MCP_ALLOW_CONTAINER_BIND=true" \
  "$IMAGE" >/dev/null

# Wait for /v1/health
HEALTH_JSON=""
for _ in $(seq 1 40); do
  if HEALTH_JSON="$(curl -fsS "http://127.0.0.1:${HTTP_PORT}/v1/health" 2>/dev/null)"; then
    break
  fi
  sleep 0.25
done

if [[ -z "$HEALTH_JSON" ]]; then
  echo "[smoke-test] FAIL: container did not become healthy on /v1/health" >&2
  docker logs "$CNAME" >&2 || true
  exit 1
fi

python3 - "$HEALTH_JSON" "$EXPECTED_VERSION" "$HTTP_PORT" "$MCP_PORT" "$API_KEY" "$EXPECTED_MCP_TOOLS" <<'PY'
import json
import sys
import urllib.error
import urllib.request

health_raw, exp_ver, http_port, mcp_port, api_key, exp_mcp = sys.argv[1:]
exp_mcp = int(exp_mcp)
base = f"http://127.0.0.1:{http_port}"
mcp_url = f"http://127.0.0.1:{mcp_port}/mcp"

def req(url, method="GET", headers=None, body=None):
    r = urllib.request.Request(url, data=body, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(r, timeout=10) as resp:
            return resp.status, resp.read().decode("utf-8", "replace"), dict(resp.headers)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace"), dict(e.headers)

# 1. Health version & status
health = json.loads(health_raw)
assert health.get("status") == "ok", f"unexpected health: {health}"
assert health.get("version") == exp_ver, f"version mismatch: got {health.get('version')}, expected {exp_ver}"
print(f"[smoke-test] OK /v1/health -> status=ok version={exp_ver}")

# 2. Embedded Console SPA
st, html, _ = req(f"{base}/console/")
assert st == 200 and "<html" in html.lower(), f"/console/ failed: status={st}"
print("[smoke-test] OK /console/ -> 200 HTML")

# 3. Auth gate on /v1/sessions
st, _, _ = req(f"{base}/v1/sessions")
assert st == 401, f"expected 401 without auth on /v1/sessions, got {st}"
st, sessions_body, _ = req(f"{base}/v1/sessions", headers={"Authorization": f"Bearer {api_key}"})
assert st == 200, f"expected 200 with Bearer auth on /v1/sessions, got {st}: {sessions_body}"
print("[smoke-test] OK /v1/sessions -> 401 unauth, 200 auth")

# 4. OpenAPI JSON contract
st, spec_raw, _ = req(f"{base}/openapi.json", headers={"Authorization": f"Bearer {api_key}"})
assert st == 200, f"/openapi.json failed: {st}"
spec = json.loads(spec_raw)
assert spec["info"]["version"] == exp_ver, f"OpenAPI version mismatch: {spec['info']['version']}"
assert "/v1/sessions/{session_id}/chats/archive" in spec["paths"]
assert "/v1/sessions/{session_id}/chats/{chat_jid}/archive" in spec["paths"]
print(f"[smoke-test] OK /openapi.json -> v{exp_ver} ({len(spec['paths'])} paths)")

# 5. MCP Streamable HTTP (initialize + tools/list)
mcp_headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json",
    "Accept": "application/json, text/event-stream",
}
init_payload = json.dumps({
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
        "protocolVersion": "2025-06-18",
        "capabilities": {},
        "clientInfo": {"name": "smoke-test", "version": "1.0"},
    },
}).encode()
st, init_body, init_resp_headers = req(mcp_url, method="POST", headers=mcp_headers, body=init_payload)
assert st == 200, f"MCP initialize failed: {st} {init_body}"
sid = next((v for k, v in init_resp_headers.items() if k.lower() == "mcp-session-id"), None)
if sid:
    mcp_headers["Mcp-Session-Id"] = sid

req(mcp_url, method="POST", headers=mcp_headers, body=json.dumps({
    "jsonrpc": "2.0",
    "method": "notifications/initialized",
}).encode())

st, tools_raw, _ = req(mcp_url, method="POST", headers=mcp_headers, body=json.dumps({
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/list",
    "params": {},
}).encode())
assert st == 200, f"MCP tools/list failed: {st} {tools_raw}"

# Parse JSON or SSE `data: {...}` frame
tools_json = None
if tools_raw.lstrip().startswith("{"):
    tools_json = json.loads(tools_raw)
else:
    for line in tools_raw.splitlines():
        if line.startswith("data:"):
            candidate = line[5:].strip()
            if candidate.startswith("{"):
                tools_json = json.loads(candidate)
                break
assert tools_json is not None, f"Could not parse MCP tools/list response: {tools_raw[:300]}"
tool_names = [t["name"] for t in tools_json["result"]["tools"]]
assert len(tool_names) == exp_mcp, f"Expected {exp_mcp} MCP tools, got {len(tool_names)}: {tool_names}"
assert "archive_chat" in tool_names, "archive_chat missing from MCP tools/list"
print(f"[smoke-test] OK MCP /mcp -> {len(tool_names)} tools verified (including archive_chat)")
PY

echo "[smoke-test] ALL CHECKS PASSED for $IMAGE!"
