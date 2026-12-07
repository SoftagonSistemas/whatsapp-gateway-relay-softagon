#!/usr/bin/env bash
set -euo pipefail

# Antigravity PreToolUse hook for `run_command`.
# Enforces deterministic project safety invariants:
#   1. Never bypass git hooks via `--no-verify` on commit or push.
#   2. Never run `docker push` while `scripts/check-i18n-docs.mjs` is failing.

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PAYLOAD="$(cat || true)"

python3 - "$REPO_ROOT" "$PAYLOAD" <<'PY'
import json
import re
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

tool_call = data.get("toolCall") or {}
args = tool_call.get("args") or {}
cmd = str(args.get("CommandLine") or args.get("command") or "")

# 1. Block `--no-verify` on git commit / git push
if re.search(r"\bgit\s+(commit|push)\b[^\n]*--no-verify\b", cmd):
    print(json.dumps({
        "decision": "deny",
        "reason": "Blocked by relay-safety-gate: never use --no-verify with git commit/push. Fix the pre-push / check-i18n-docs / clippy / test failures instead.",
    }))
    sys.exit(0)

# 2. Block `docker push` if parity checks fail
if re.search(r"\bdocker\s+push\b", cmd):
    runner = shutil.which("bun") or shutil.which("node")
    if runner:
        proc = subprocess.run(
            [runner, "scripts/check-i18n-docs.mjs"],
            cwd=repo_root,
            capture_output=True,
            text=True,
            timeout=10,
        )
        if proc.returncode != 0:
            details = (proc.stderr or proc.stdout).strip().splitlines()[:8]
            print(json.dumps({
                "decision": "deny",
                "reason": "Blocked by relay-safety-gate: scripts/check-i18n-docs.mjs failed before docker push:\n" + "\n".join(details),
            }))
            sys.exit(0)

print(json.dumps({"decision": "allow"}))
PY
