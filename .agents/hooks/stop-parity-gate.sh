#!/usr/bin/env bash
set -euo pipefail

# Antigravity Stop hook.
# When the agent finishes a turn after modifying tracked files, runs the fast
# (~50ms) `scripts/check-i18n-docs.mjs` parity check and blocks stopping if any
# version, MCP count, webhook event, i18n, PII, or screenshot drift exists.

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PAYLOAD="$(cat || true)"

python3 - "$REPO_ROOT" "$PAYLOAD" <<'PY'
import json
import shutil
import subprocess
import sys

repo_root = sys.argv[1]
raw = sys.argv[2]

try:
    data = json.loads(raw) if raw.strip() else {}
except Exception:
    print(json.dumps({"decision": "allow"}))
    sys.exit(0)

# Never loop or interfere with abnormal/in-progress stops
if (
    data.get("continuationActive")
    or data.get("terminationReason") not in (None, "", "NO_TOOL_CALL")
    or data.get("fullyIdle") is False
):
    print(json.dumps({"decision": "allow"}))
    sys.exit(0)

# Only run parity check when tracked repository files were actually modified
status = subprocess.run(
    ["git", "status", "--porcelain", "--untracked-files=no"],
    cwd=repo_root,
    capture_output=True,
    text=True,
    timeout=5,
)
changed = [
    line for line in status.stdout.splitlines()
    if line.strip() and not line.strip().endswith("console/tsconfig.tsbuildinfo")
]
if not changed:
    print(json.dumps({"decision": "allow"}))
    sys.exit(0)

runner = shutil.which("bun") or shutil.which("node")
if not runner:
    print(json.dumps({"decision": "allow"}))
    sys.exit(0)

proc = subprocess.run(
    [runner, "scripts/check-i18n-docs.mjs"],
    cwd=repo_root,
    capture_output=True,
    text=True,
    timeout=10,
)
if proc.returncode != 0:
    details = (proc.stderr or proc.stdout).strip().splitlines()[:12]
    print(json.dumps({
        "decision": "continue",
        "reason": "Parity gate failed before turn completion (scripts/check-i18n-docs.mjs):\n"
        + "\n".join(details)
        + "\nFix these parity issues before finishing.",
    }))
    sys.exit(0)

print(json.dumps({"decision": "allow"}))
PY
