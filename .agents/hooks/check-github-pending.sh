#!/usr/bin/env bash
set -euo pipefail

# Consume stdin payload sent by Antigravity SessionStart hook
cat >/dev/null || true

REPO="SoftagonSistemas/whatsapp-gateway-relay-softagon"

if ! command -v gh >/dev/null 2>&1; then
  echo '{}'
  exit 0
fi

# Fetch open PRs and open Issues with a short timeout so startup is never blocked
PRS_JSON="$(timeout 8 gh pr list --repo "$REPO" --state open --limit 20 --json number,title,author,url,isDraft,mergeable,updatedAt 2>/dev/null || echo '[]')"
ISSUES_JSON="$(timeout 8 gh issue list --repo "$REPO" --state open --limit 20 --json number,title,author,url,labels,updatedAt 2>/dev/null || echo '[]')"

python3 - "$PRS_JSON" "$ISSUES_JSON" "$REPO" <<'PY'
import json
import sys

def safe_load(raw):
    try:
        data = json.loads(raw)
        return data if isinstance(data, list) else []
    except Exception:
        return []

prs = safe_load(sys.argv[1])
issues = safe_load(sys.argv[2])
repo = sys.argv[3]

lines_md = [f"### GitHub pendente — `{repo}`"]
lines_sys = [f"Startup GitHub check for {repo}: {len(prs)} open PR(s), {len(issues)} open issue(s)."]

if not prs and not issues:
    lines_md.append("Nenhum PR ou issue aberto no momento.")
else:
    if prs:
        lines_md.append(f"\n**Pull Requests abertos ({len(prs)}):**")
        lines_sys.append("Open PRs:")
        for pr in prs:
            num = pr.get("number")
            title = pr.get("title", "")
            author = (pr.get("author") or {}).get("login", "unknown")
            url = pr.get("url", "")
            flags = []
            if pr.get("isDraft"):
                flags.append("draft")
            if pr.get("mergeable") == "CONFLICTING":
                flags.append("conflito")
            suffix = f" `{' · '.join(flags)}`" if flags else ""
            lines_md.append(f"- [#{num}]({url}) {title} — `@{author}`{suffix}")
            lines_sys.append(f"  - PR #{num}: {title} (by @{author}, url={url}{', ' + ', '.join(flags) if flags else ''})")
    else:
        lines_md.append("\n**Pull Requests abertos:** 0")

    if issues:
        lines_md.append(f"\n**Issues abertos ({len(issues)}):**")
        lines_sys.append("Open Issues:")
        for iss in issues:
            num = iss.get("number")
            title = iss.get("title", "")
            author = (iss.get("author") or {}).get("login", "unknown")
            url = iss.get("url", "")
            labels = [l.get("name", "") for l in (iss.get("labels") or []) if l.get("name")]
            label_str = f" ({', '.join(labels)})" if labels else ""
            lines_md.append(f"- [#{num}]({url}) {title} — `@{author}`{label_str}")
            lines_sys.append(f"  - Issue #{num}: {title} (by @{author}, url={url}{label_str})")
    else:
        lines_md.append("\n**Issues abertos:** 0")

payload = {
    "injectSteps": [
        {
            "systemMessage": {
                "systemMessage": "\n".join(lines_sys),
                "metadata": {
                    "user_markdown": "\n".join(lines_md),
                },
            }
        }
    ]
}
print(json.dumps(payload, ensure_ascii=False))
PY
