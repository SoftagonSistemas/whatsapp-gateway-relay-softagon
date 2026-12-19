export const RELAY_META = {
  version: '0.4.15',
  siteUrl: 'https://relay.softagon.app',
  repoUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon',
  releasesUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/releases',
  dockerHubUrl: 'https://hub.docker.com/r/softagon/relay',
  dockerImage: 'softagon/relay:latest',
  grokDirectoryUrl: 'https://www.grokbottemplates.dev/templates/softagon-relay-whatsapp-assistant',
  grokImportUrl: 'https://x.ai/bot/Xe4LpCGaepuE-J2BYH363',
  grokGuideUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/grok-bot.md',
  nativeGuideUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/native-and-sandboxes.md',
  readmeUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/README.md',
  openapiUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/openapi/openapi.yaml',
  changelogUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/CHANGELOG.md',
  securityUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/SECURITY.md',
  contributingUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/CONTRIBUTING.md',
  issuesUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/issues',
  composeUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/compose.yaml',
  licenseUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/LICENSE',
  whatsappRustUrl: 'https://github.com/oxidezap/whatsapp-rust',
  astroUrl: 'https://astro.build',
  softagonUrl: 'https://softagon.com.br',
  fellowUrl: 'https://fellow.run',
  license: 'Apache-2.0',
} as const

export interface InstallPromptPreset {
  id: 'docker' | 'native' | 'grok' | 'mcp'
  label: string
  badge: string
  targetHint: string
  prompt: string
}

export const INSTALL_PROMPTS: InstallPromptPreset[] = [
  {
    id: 'docker',
    label: 'Docker / VPS',
    badge: 'Recommended',
    targetHint: 'Best for VPS, home servers & Docker Desktop',
    prompt: `Install and configure Softagon Relay (https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon) on this machine using Docker with hardened safe defaults:

1. Check if Docker is installed and verify port 127.0.0.1:8080 (and 8091 if enabling MCP HTTP) is free.
2. Create an isolated directory ~/softagon-relay and generate a random 256-bit API key into ~/softagon-relay/.api_key with chmod 600. Never print, echo, or log the key value in chat.
3. Run the official image softagon/relay:latest bound strictly to loopback:
   - Volume: relay-data:/data
   - Port: 127.0.0.1:8080:8080 (do NOT expose publicly without a TLS reverse proxy)
   - Restart policy: --restart unless-stopped
   - Optional MCP Streamable HTTP: -p 127.0.0.1:8091:8091 -e MCP_HTTP_ENABLED=true -e MCP_HTTP_HOST=0.0.0.0 -e MCP_ALLOW_CONTAINER_BIND=true -e MCP_ALLOW_DESTRUCTIVE=false
   - Whisper offline voice transcription: TRANSCRIPTION_ENABLED=true (default base model, lazy-loaded, unloads after 180s idle)
4. Wait for GET http://127.0.0.1:8080/v1/health to return HTTP 200.
5. Create a session via POST /v1/sessions (using the key read from ~/softagon-relay/.api_key, never echoed) and generate a zero-login pairing link via POST /v1/sessions/{id}/pair-link (or an 8-character phone code via POST /v1/sessions/{id}/pair-code if I ask).
6. Show me only the localhost console URL (http://127.0.0.1:8080/console), the pairing URL, health status, and where the key file is stored (chmod 600).`,
  },
  {
    id: 'native',
    label: 'Native / Sandbox',
    badge: 'No Docker',
    targetHint: 'Best for AI cloud computers (Muse, Grok Bot), Raspberry Pi & rootless Linux',
    prompt: `Install Softagon Relay as a native Linux binary (no Docker required) with 100% feature parity (Whisper enabled, 10-language Web Console, SQLite WAL, 30 MCP tools):

Reference guide: https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/native-and-sandboxes.md

1. Choose a persistent workspace directory (e.g. RELAY_HOME="$HOME/workspace/softagon-relay"). Never place a test copy inside a subfolder of a live Relay directory.
2. Detect architecture (x86_64 or arm64), fetch the latest GitHub Release tag from SoftagonSistemas/whatsapp-gateway-relay-softagon, download both softagon-relay-<tag>-linux-<arch>.tar.gz and its .sha256 file, and verify integrity with sha256sum -c before extracting into "$RELAY_HOME/bin/softagon-relay".
3. Create "$RELAY_HOME/.api_key" (umask 077, openssl rand -hex 32, chmod 600). Never print or echo the key.
4. Write "$RELAY_HOME/.env" (chmod 600) with:
   - APP_HOST=127.0.0.1, APP_PORT=8080
   - RELAY_API_KEY_FILE=$RELAY_HOME/.api_key
   - DATA_DIR=$RELAY_HOME/data, RELAY_DATABASE_PATH=$RELAY_HOME/data/relay.db, WHATSAPP_DATABASE_PATH=$RELAY_HOME/data/whatsapp-sessions.db
   - TRANSCRIPTION_ENABLED=true, TRANSCRIPTION_MODEL=base, TRANSCRIPTION_PRELOAD=false, TRANSCRIPTION_IDLE_UNLOAD_SECONDS=180, TRANSCRIPTION_THREADS=1
   - MCP_HTTP_ENABLED=true, MCP_HTTP_HOST=127.0.0.1, MCP_HTTP_PORT=8091, MCP_ALLOW_DESTRUCTIVE=false
5. Start it detached with explicit env isolation:
   RELAY_ENV_FILE="$RELAY_HOME/.env" nohup "$RELAY_HOME/bin/softagon-relay" serve > "$RELAY_HOME/relay.log" 2>&1 &
6. Verify GET http://127.0.0.1:8080/v1/health returns HTTP 200.
7. Create a WhatsApp session and return a zero-login pairing link (/pair/{token}) or ask for my phone number to generate an 8-character pairing code.`,
  },
  {
    id: 'grok',
    label: 'Grok Bot',
    badge: '1-Click Ready',
    targetHint: 'Persistent /workspace install + auto-renewing QR + 5-min watchdog routine',
    prompt: `Set up Softagon Relay as my WhatsApp Assistant on this Grok Bot computer following the official recipe:
- Template blueprint: https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/integrations/grok-bot/TEMPLATE.md
- Directory listing: https://www.grokbottemplates.dev/templates/softagon-relay-whatsapp-assistant

1. First check GET http://127.0.0.1:8080/v1/health. If it already returns 200, reuse that running Relay (do NOT install a second copy).
2. If not running and /workspace/softagon-relay/ensure-running.sh exists, run it.
3. Otherwise install using the official scripts (with WEBHOOK_COALESCE_SECONDS=4 enabled automatically to protect hourly routine quotas):
   curl -fsSL https://raw.githubusercontent.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/main/integrations/grok-bot/setup.sh -o /tmp/setup-relay.sh
   curl -fsSL https://raw.githubusercontent.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/main/integrations/grok-bot/ensure-running.sh -o /tmp/ensure-running.sh
   chmod +x /tmp/setup-relay.sh /tmp/ensure-running.sh && /tmp/setup-relay.sh
4. Never print .env or RELAY_API_KEY in chat.
5. Create a session if none is connected, call POST /v1/sessions/{id}/pair-link, and open http://127.0.0.1:8080/pair/<token> directly in Chrome (zero login, auto-renews QR for 10 minutes).
6. Ask which operating mode I prefer:
   - Mode A (Business hours): create a "Softagon Relay watchdog" routine (*/5 8-17 * * 1-5 in my time zone).
   - Mode B (True 24/7): connect to my external HTTPS Relay with bearer_token webhook + 4s coalescing.
7. Always confirm recipient and content before sending outbound WhatsApp messages.`,
  },
  {
    id: 'mcp',
    label: 'MCP Server',
    badge: '30 Tools',
    targetHint: 'Connect Claude Desktop, Cursor, Antigravity, or VS Code to WhatsApp',
    prompt: `Connect Softagon Relay's native local MCP Server (30 tools) to my AI client (Claude Desktop, Cursor, Antigravity, or VS Code):

1. First verify whether Softagon Relay is already running at http://127.0.0.1:8080/v1/health.
   - If running with MCP HTTP enabled: connect to Streamable HTTP at http://127.0.0.1:8091/mcp with Authorization: Bearer <key from .api_key or .env>. Do NOT start a second server touching the same WhatsApp session!
   - If running in Docker without MCP HTTP: recommend enabling MCP_HTTP_ENABLED=true on loopback (127.0.0.1:8091) OR configure STDIO via docker run (without MCP_RESTORE_SESSIONS=true so it reads SQLite safely without hijacking the WebSocket).
   - If using the native binary standalone (no serve process running): configure STDIO using softagon-relay mcp --stdio with RELAY_ENV_FILE pointing to the isolated .env.
2. Keep MCP_ALLOW_DESTRUCTIVE=false so logout_session and delete_session remain blocked unless I explicitly authorize them.
3. Never print or commit RELAY_API_KEY in plain text; read it from the local secret file or env config.
4. Test the connection by calling the read-only list_sessions tool and confirm how many sessions exist (without leaking private phone numbers or contact names in logs).`,
  },
]

export const CONSOLE_TABS = [
  {
    id: 'walkthrough',
    label: 'Demo',
    src: '/images/demo.gif',
    alt: 'Softagon Relay Web Console interactive walkthrough showing pairing, sessions, and events',
    caption: 'Embedded Vue 3 Console · zero extra container',
  },
  {
    id: 'home',
    label: '⌘K',
    src: '/images/home.png',
    alt: 'Softagon Relay Raycast-style command palette home screen',
    caption: 'Keyboard-first command palette (⌘K / Ctrl+K)',
  },
  {
    id: 'mcp',
    label: 'MCP',
    src: '/images/mcp.png',
    alt: 'Softagon Relay built-in MCP Server documentation showing 30 tools and copyable configs',
    caption: 'Copyable JSON snippets & searchable tool catalog',
  },
  {
    id: 'session',
    label: 'Session',
    src: '/images/session.png',
    alt: 'Softagon Relay session management view with Whisper, storage, and webhook status',
    caption: 'Personal & WhatsApp Business / Coexistence',
  },
  {
    id: 'events',
    label: 'Events',
    src: '/images/events.png',
    alt: 'Softagon Relay HMAC-SHA256 webhooks and event delivery log',
    caption: '12 signed events with persistent retry outbox',
  },
  {
    id: 'api',
    label: 'API',
    src: '/images/api.png',
    alt: 'Softagon Relay interactive OpenAPI 3.2.1 runner',
    caption: 'Live /v1 OpenAPI 3.2.1 & Scalar docs',
  },
] as const

export const MCP_SNIPPETS = {
  http: {
    label: 'Streamable HTTP',
    note: 'Recommended when serve is already running. Binds to 127.0.0.1:8091 with Origin validation and Bearer auth.',
    code: `{
  "mcpServers": {
    "softagon-relay": {
      "type": "http",
      "url": "http://127.0.0.1:8091/mcp",
      "headers": {
        "Authorization": "Bearer <your-relay-api-key>"
      }
    }
  }
}`,
  },
  docker: {
    label: 'STDIO (Docker)',
    note: 'Safe read/send alongside a running server. Never add MCP_RESTORE_SESSIONS=true while another serve owns /data.',
    code: `{
  "mcpServers": {
    "softagon-relay": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm",
        "-v", "relay-data:/data",
        "-e", "RELAY_API_KEY",
        "softagon/relay:latest",
        "mcp", "--stdio"
      ],
      "env": {
        "RELAY_API_KEY": "<your-relay-api-key>"
      }
    }
  }
}`,
  },
  binary: {
    label: 'STDIO (Binary)',
    note: 'Direct native executable with explicit RELAY_ENV_FILE isolation. Logs go to stderr.',
    code: `{
  "mcpServers": {
    "softagon-relay": {
      "command": "/path/to/softagon-relay",
      "args": ["mcp", "--stdio"],
      "env": {
        "RELAY_ENV_FILE": "/path/to/softagon-relay/.env"
      }
    }
  }
}`,
  },
} as const

export const MCP_TOOLS = [
  { name: 'list_sessions', group: 'Sessions', destructive: false },
  { name: 'create_session', group: 'Sessions', destructive: false },
  { name: 'create_pairing_link', group: 'Pairing', destructive: false },
  { name: 'request_pair_code', group: 'Pairing', destructive: false },
  { name: 'get_session_status', group: 'Sessions', destructive: false },
  { name: 'list_chats', group: 'Chats', destructive: false },
  { name: 'search_messages', group: 'Messages', destructive: false },
  { name: 'get_chat_messages', group: 'Messages', destructive: false },
  { name: 'get_message_transcription', group: 'Whisper', destructive: false },
  { name: 'get_contact', group: 'Contacts', destructive: false },
  { name: 'list_contacts', group: 'Contacts', destructive: false },
  { name: 'save_contact', group: 'Contacts', destructive: false },
  { name: 'sync_contacts', group: 'Contacts', destructive: false },
  { name: 'check_whatsapp', group: 'Contacts', destructive: false },
  { name: 'get_profile_picture', group: 'Contacts', destructive: false },
  { name: 'list_groups', group: 'Groups', destructive: false },
  { name: 'get_group_info', group: 'Groups', destructive: false },
  { name: 'subscribe_presence', group: 'Presence', destructive: false },
  { name: 'send_chat_presence', group: 'Presence', destructive: false },
  { name: 'archive_chat', group: 'Chats', destructive: false },
  { name: 'mark_read', group: 'Chats', destructive: false },
  { name: 'send_text_message', group: 'Send', destructive: false },
  { name: 'send_media_message', group: 'Send', destructive: false },
  { name: 'send_reaction', group: 'Send', destructive: false },
  { name: 'send_location', group: 'Send', destructive: false },
  { name: 'send_contact', group: 'Send', destructive: false },
  { name: 'edit_message', group: 'Messages', destructive: false },
  { name: 'revoke_message', group: 'Messages', destructive: false },
  { name: 'logout_session', group: 'Guarded', destructive: true },
  { name: 'delete_session', group: 'Guarded', destructive: true },
] as const

export const WEBHOOK_EVENTS = [
  'session.status',
  'session.disconnected',
  'message.received',
  'message.sent',
  'message.edited',
  'message.revoked',
  'message.ack',
  'message.transcription.completed',
  'message.transcription.failed',
  'group.updated',
  'chat.presence',
  'chat.archived',
] as const

export const COMPARISON_ROWS = [
  {
    metric: 'Steady-state RAM (1 session)',
    relay: '31.7–32.1 MiB (~4–5 MiB idle)',
    typical: '350–900+ MiB (Chromium + Node.js)',
  },
  {
    metric: 'Container / binary size',
    relay: '~55 MB single artifact',
    typical: '450 MB – 1.4 GB image',
  },
  {
    metric: 'External databases required',
    relay: 'None (embedded SQLite WAL)',
    typical: 'Often PostgreSQL + Redis / RabbitMQ',
  },
  {
    metric: 'Offline voice transcription',
    relay: 'Built-in whisper.cpp (pure-Rust Opus, no FFmpeg)',
    typical: 'External API key or separate FFmpeg worker',
  },
  {
    metric: 'Native AI agent MCP Server',
    relay: '30 tools (STDIO + Streamable HTTP, audit log)',
    typical: 'Rarely included or REST-only wrapper',
  },
  {
    metric: 'No-Docker / AI Sandbox support',
    relay: 'SHA-256 Linux x86_64 & arm64 (100% parity)',
    typical: 'Usually Docker + Chromium required',
  },
  {
    metric: 'Built-in Web Console',
    relay: '10 languages, ⌘K palette, WebMCP-ready',
    typical: 'Separate frontend or English-only',
  },
] as const

export const LOCALES = [
  {
    code: 'en',
    label: 'English',
    region: 'Global',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/en/README.md',
  },
  {
    code: 'pt-BR',
    label: 'Português',
    region: 'Brasil',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/pt-BR/README.md',
  },
  {
    code: 'es',
    label: 'Español',
    region: 'LatAm / ES',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/es/README.md',
  },
  {
    code: 'fr',
    label: 'Français',
    region: 'Global',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/fr/README.md',
  },
  {
    code: 'id',
    label: 'Bahasa Indonesia',
    region: 'ID',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/id/README.md',
  },
  {
    code: 'bew',
    label: 'Basa Betawi',
    region: 'Jakarta',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/bew/README.md',
  },
  {
    code: 'su',
    label: 'Basa Sunda',
    region: 'Bandung',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/su/README.md',
  },
  {
    code: 'jv',
    label: 'Basa Jawa',
    region: 'Surabaya',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/jv/README.md',
  },
  {
    code: 'bbc',
    label: 'Batak Toba',
    region: 'Medan',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/bbc/README.md',
  },
  {
    code: 'ms',
    label: 'Bahasa Melayu',
    region: 'Medan / MY',
    docUrl: 'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/ms/README.md',
  },
] as const

export const FAQS = [
  {
    q: 'How does the copy-paste AI install prompt work?',
    a: 'Pick your environment (Docker/VPS, Native/Sandbox, Grok Bot, or MCP), copy the prompt, and paste it into Claude Code, Cursor, Codex, Grok Bot, Muse, or Antigravity. It instructs the agent to verify SHA-256 checksums, store a random 256-bit key in a chmod 600 file (never echoed to chat), bind strictly to 127.0.0.1, isolate .env paths, and verify /v1/health before giving you a zero-login pairing link.',
  },
  {
    q: 'How much RAM does Softagon Relay use vs Chromium-based gateways?',
    a: 'In an 8-hour continuous production soak test with a live WhatsApp account, Softagon Relay ran at 31.7–32.1 MiB RAM steady-state (~4–5 MiB idle) inside a ~55 MB compressed Docker image. Headless Chromium + Node.js stacks commonly need 350–900+ MiB.',
  },
  {
    q: 'Are any features removed in the native Linux binary?',
    a: 'Zero. Both Docker and the linux-x86_64 / linux-arm64 native binaries are built from the exact same Rust executable with offline whisper.cpp transcription, embedded 10-language Web Console, SQLite WAL, OpenAPI 3.2.1, HMAC-SHA256 webhooks, and all 30 MCP tools enabled.',
  },
  {
    q: 'Does it require PostgreSQL, Redis, RabbitMQ, or FFmpeg?',
    a: 'No. Sessions, messages, webhook delivery retries, and MCP audit logs run inside embedded SQLite (WAL mode). OGG/Opus voice-note decoding uses pure Rust (symphonia + rubato) before lazy-loaded local whisper.cpp inference.',
  },
  {
    q: 'Why does the site use Astro + Fellow Framework?',
    a: 'This landing page is built with Astro and @fellowframework/astro on Bun so both humans and AI agents get first-class access — clean HTML for humans plus generated /llms.txt, /index.md, and /sitemap.xml routes for coding agents.',
  },
  {
    q: 'Is Softagon Relay affiliated with Meta or WhatsApp?',
    a: 'No. It is an independent, unofficial open-source project (Apache-2.0) built on whatsapp-rust. Review Meta’s Terms of Service, deploy behind TLS if exposing externally, and store encrypted backups of your data directory.',
  },
] as const
