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
  skillUrl: 'https://relay.softagon.app/skill.md',
  skillRepoUrl:
    'https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/SKILL.md',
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
  id: 'chatgpt' | 'claude' | 'cursor' | 'grok'
  label: string
  shortLabel: string
  badge: string
  targetHint: string
  prompt: string
}

export const DEFAULT_PROMPT_ID = 'chatgpt' as const

export const INSTALL_PROMPTS: InstallPromptPreset[] = [
  {
    id: 'chatgpt',
    label: 'Copy for ChatGPT',
    shortLabel: 'ChatGPT',
    badge: 'Guided',
    targetHint: 'Plain-English step-by-step setup (great for founders & first-time users)',
    prompt: `I want to connect my AI assistant to WhatsApp privately on my own computer using Softagon Relay (free & open source).

Follow the official setup instructions here: https://relay.softagon.app/skill.md

Please guide me one short step at a time in plain, non-technical English:
1. Ask whether I have Docker or prefer the direct Linux install (no Docker).
2. Install Softagon Relay safely on my own computer (keep it local-only on 127.0.0.1 and save the secret key in a protected file — never print it in chat).
3. Check that it is running properly (http://127.0.0.1:8080/v1/health).
4. Generate a private QR code link so I can scan it with my phone (WhatsApp -> Linked devices) — no passwords or keys to type.
5. Confirm when it is connected, and always ask me before sending any message to someone else.`,
  },
  {
    id: 'claude',
    label: 'Copy for Claude',
    shortLabel: 'Claude',
    badge: 'Recommended',
    targetHint: 'Works with Claude Desktop, Claude Code & Cowork',
    prompt: `Read https://relay.softagon.app/skill.md and install Softagon Relay so you can read, transcribe voice notes, and reply on WhatsApp privately on my computer.

Rules:
- First check GET http://127.0.0.1:8080/v1/health — if it is already running, reuse it and do not start a second copy.
- Choose Docker (softagon/relay:latest) or the SHA-256 verified native Linux binary based on my system.
- Keep everything bound to 127.0.0.1, store the random API key in a chmod 600 file via RELAY_API_KEY_FILE, use an explicit RELAY_ENV_FILE, and keep MCP_ALLOW_DESTRUCTIVE=false. Never print secrets or phone numbers in chat.
- After verifying /v1/health returns 200, create a session and give me the zero-login QR pairing link (/pair/{token}) or ask for my number to generate an 8-character code.
- If I want you connected directly, wire up the local MCP server at http://127.0.0.1:8091/mcp and test with list_sessions.`,
  },
  {
    id: 'cursor',
    label: 'Copy for Cursor / Codex',
    shortLabel: 'Cursor / Codex',
    badge: 'Dev Agent',
    targetHint: 'Fast autonomous install for Cursor, Codex, VS Code & Antigravity',
    prompt: `Install and verify Softagon Relay locally by following https://relay.softagon.app/skill.md (full spec: https://relay.softagon.app/llms-full.txt).

Execute end-to-end:
1. Reuse an existing instance if http://127.0.0.1:8080/v1/health returns 200.
2. Otherwise install Docker (softagon/relay:latest) or the latest SHA-256 verified linux-x86_64/arm64 binary with 100% parity (Whisper on, 10-language Console, SQLite WAL, 30 MCP tools).
3. Enforce loopback-only binding (127.0.0.1), chmod 600 .api_key (RELAY_API_KEY_FILE), explicit RELAY_ENV_FILE isolation, and MCP_ALLOW_DESTRUCTIVE=false. Never echo secrets.
4. Confirm /v1/health returns 200 and output a zero-login /pair/{token} link for WhatsApp pairing plus the local MCP config JSON (Streamable HTTP on 127.0.0.1:8091/mcp).`,
  },
  {
    id: 'grok',
    label: 'Copy for Grok Bot',
    shortLabel: 'Grok Bot',
    badge: '1-Click Ready',
    targetHint: 'Persistent /workspace install + auto-renewing QR + 5-min watchdog routine',
    prompt: `Follow https://relay.softagon.app/skill.md and the Grok Bot template at https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/integrations/grok-bot/TEMPLATE.md to connect my WhatsApp on this Grok Bot computer.

1. Check GET http://127.0.0.1:8080/v1/health first — reuse Relay if already running.
2. Otherwise run /workspace/softagon-relay/ensure-running.sh, or install with setup.sh (sets WEBHOOK_COALESCE_SECONDS=4 automatically).
3. Never print .env or RELAY_API_KEY in chat.
4. Create a session if needed and open http://127.0.0.1:8080/pair/<token> directly in Chrome (zero login, auto-renews QR for 10 minutes).
5. Ask if I want Mode A (business-hours 5-min watchdog routine) or Mode B (external 24/7 server with bearer_token webhook).
6. Always confirm recipient and content before sending outbound WhatsApp messages.`,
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

export const PAIN_POINTS = [
  {
    tag: 'Voice notes',
    before: 'A client sends a 3-minute voice note. Your AI can’t hear it, so you listen, type it out, paste into ChatGPT, and paste back.',
    after: 'Softagon Relay transcribes voice notes privately on your computer and hands your AI the full thread — ready for you to approve.',
  },
  {
    tag: 'Pricing & bloat',
    before: 'Official API replies now charge per message past 1,000/mo, while old self-hosted stacks eat 1 GB of RAM with Chromium, Postgres & Redis.',
    after: 'Self-host in one ~55 MB app (~32 MiB RAM) with zero external databases, zero extra Whisper API bills, and no per-message markup.',
  },
  {
    tag: 'Security & QR friction',
    before: 'QR codes expire before you grab your phone, and brittle setups ask you to paste secret API keys straight into chat history.',
    after: 'Zero-login QR link auto-renews for 10 minutes. Secret keys stay locked in a chmod 600 file — never printed in chat.',
  },
  {
    tag: 'Safety & control',
    before: 'Nobody wants a rogue bot spamming customers, losing their number, or deleting a live WhatsApp session by accident.',
    after: 'Human-in-the-loop by default: your AI asks before sending, and destructive actions (logout/delete) are hard-blocked.',
  },
] as const

export const USE_CASES = [
  {
    title: 'Morning chat briefing',
    desc: 'Read and summarize unread client messages every morning before you open WhatsApp.',
  },
  {
    title: 'Voice-note to bullet points',
    desc: 'Turn long audio messages into clean summaries and action items — audio never leaves your machine.',
  },
  {
    title: 'Human-approved replies',
    desc: 'Draft helpful answers to routine FAQs during business hours and send only after you confirm.',
  },
  {
    title: 'Zero-friction automations',
    desc: 'Connect Claude Desktop, Cursor, Grok Bot, or n8n to real WhatsApp chats without building glue code.',
  },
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
    q: 'Will this get my WhatsApp number banned?',
    a: 'Be realistic about unofficial clients: Softagon Relay uses whatsapp-rust and is not affiliated with Meta. It is built for personal assistants, internal workflows, and human-paced replies where you approve outbound messages — never for cold bulk blasts or automated spam.',
  },
  {
    q: 'Do I need to be a developer to set this up?',
    a: 'No. Click "Copy setup prompt", paste it into ChatGPT, Claude, Cursor, or Grok Bot, and follow the steps. Your AI installs everything privately on your computer using SKILL.md, keeps secrets out of chat, and hands you a QR code to scan with your phone.',
  },
  {
    q: 'What is SKILL.md and how do I use it?',
    a: 'SKILL.md is a single instruction file hosted at https://relay.softagon.app/skill.md (and in the GitHub repo root). Point any coding or desktop AI agent at that link and it reads, installs, checks health, and prepares WhatsApp pairing automatically.',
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
