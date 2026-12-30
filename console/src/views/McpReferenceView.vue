<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Check,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  Terminal,
} from 'lucide-vue-next';
import TopBar from '../components/TopBar.vue';
import { useAuth } from '../composables/useAuth';
import { normalizeText } from '../composables/usePhone';
import { docsLocale } from '../i18n';

type ToolSafety = 'read' | 'write' | 'guarded';
type ToolGroupKey = 'sessions' | 'messages' | 'contacts' | 'admin';

interface McpToolParam {
  name: string;
  required?: boolean;
  type: string;
}

interface McpToolDef {
  name: string;
  group: ToolGroupKey;
  safety: ToolSafety;
  summary: string;
  params: McpToolParam[];
  example: Record<string, unknown>;
}

const MCP_TOOLS: McpToolDef[] = [
  // Sessions & pairing (5)
  {
    name: 'list_sessions',
    group: 'sessions',
    safety: 'read',
    summary: 'List all WhatsApp sessions with ID, name, live connection status, phone number, and JID.',
    params: [],
    example: {},
  },
  {
    name: 'create_session',
    group: 'sessions',
    safety: 'write',
    summary: 'Create a new WhatsApp session and start its pairing cycle.',
    params: [
      { name: 'name', required: true, type: 'string' },
      { name: 'transcription_language', type: 'string?' },
    ],
    example: { name: 'support-main', transcription_language: 'pt' },
  },
  {
    name: 'create_pairing_link',
    group: 'sessions',
    safety: 'write',
    summary: 'Create a temporary zero-login pairing page (/pair/{token}) with auto-renewing QR code and 8-digit code tab.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'ttl_seconds', type: 'number?' },
    ],
    example: { session_id: 'sess_...', ttl_seconds: 600 },
  },
  {
    name: 'request_pair_code',
    group: 'sessions',
    safety: 'write',
    summary: 'Request an 8-character WhatsApp phone pairing code (XXXX-XXXX) when the user cannot scan a QR code.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'phone_number', required: true, type: 'string' },
    ],
    example: { session_id: 'sess_...', phone_number: '5511999990001' },
  },
  {
    name: 'get_session_status',
    group: 'sessions',
    safety: 'read',
    summary: 'Get the live connection status, status_reason, phone number, and JID of a session.',
    params: [{ name: 'session_id', required: true, type: 'string' }],
    example: { session_id: 'sess_...' },
  },

  // Messages, media & audio (13)
  {
    name: 'list_chats',
    group: 'messages',
    safety: 'read',
    summary: 'List recent WhatsApp conversations with optional search filter across JID, phone, text, and transcriptions.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'query', type: 'string?' },
      { name: 'limit', type: 'number?' },
    ],
    example: { session_id: 'sess_...', query: 'pedido', limit: 20 },
  },
  {
    name: 'search_messages',
    group: 'messages',
    safety: 'read',
    summary: 'Search stored WhatsApp messages by text body, media caption, or offline Whisper audio transcription.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'query', required: true, type: 'string' },
      { name: 'limit', type: 'number?' },
    ],
    example: { session_id: 'sess_...', query: 'nota fiscal', limit: 20 },
  },
  {
    name: 'get_chat_messages',
    group: 'messages',
    safety: 'read',
    summary: 'Get chronological message history (including voice-note transcriptions and quoted replies) for a chat.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'chat_jid', required: true, type: 'string' },
      { name: 'limit', type: 'number?' },
    ],
    example: { session_id: 'sess_...', chat_jid: '5511999990001@s.whatsapp.net', limit: 30 },
  },
  {
    name: 'get_message_transcription',
    group: 'messages',
    safety: 'read',
    summary: 'Get the local Whisper speech-to-text transcription for a specific audio message ID.',
    params: [{ name: 'message_id', required: true, type: 'string' }],
    example: { message_id: 'msg_...' },
  },
  {
    name: 'send_text_message',
    group: 'messages',
    safety: 'write',
    summary: 'Send a WhatsApp text message (with optional reply_to_message_id and idempotency_key). Audited in SQLite.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'to', required: true, type: 'string' },
      { name: 'text', required: true, type: 'string' },
      { name: 'reply_to_message_id', type: 'string?' },
      { name: 'idempotency_key', type: 'string?' },
    ],
    example: { session_id: 'sess_...', to: '5511999990001', text: 'Olá! Como posso ajudar?' },
  },
  {
    name: 'send_media_message',
    group: 'messages',
    safety: 'write',
    summary: 'Send image, video, audio (PTT voice note), document, or sticker via media_url or data_base64.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'to', required: true, type: 'string' },
      { name: 'media_type', required: true, type: 'image|video|audio|document|sticker' },
      { name: 'media_url', type: 'string?' },
      { name: 'data_base64', type: 'string?' },
      { name: 'caption', type: 'string?' },
      { name: 'as_voice_note', type: 'boolean?' },
    ],
    example: {
      session_id: 'sess_...',
      to: '5511999990001',
      media_type: 'document',
      media_url: 'https://example.com/catalog.pdf',
      caption: 'Catálogo atualizado',
    },
  },
  {
    name: 'send_reaction',
    group: 'messages',
    safety: 'write',
    summary: 'React to a WhatsApp message with an emoji (or empty string to remove a reaction).',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'chat_jid', required: true, type: 'string' },
      { name: 'message_external_id', required: true, type: 'string' },
      { name: 'emoji', required: true, type: 'string' },
      { name: 'from_me', type: 'boolean?' },
    ],
    example: {
      session_id: 'sess_...',
      chat_jid: '5511999990001@s.whatsapp.net',
      message_external_id: '3EB0...',
      emoji: '👍',
    },
  },
  {
    name: 'send_chat_presence',
    group: 'messages',
    safety: 'write',
    summary: 'Send typing, recording, or paused presence indicator to a chat.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'chat_jid', required: true, type: 'string' },
      { name: 'state', required: true, type: 'composing|recording|paused' },
    ],
    example: { session_id: 'sess_...', chat_jid: '5511999990001@s.whatsapp.net', state: 'composing' },
  },
  {
    name: 'archive_chat',
    group: 'messages',
    safety: 'write',
    summary: 'Archive or unarchive a WhatsApp chat (individual or group) via App State Sync.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'chat_jid', required: true, type: 'string' },
      { name: 'archived', type: 'boolean (default true)' },
    ],
    example: { session_id: 'sess_...', chat_jid: '5511999990001@s.whatsapp.net', archived: true },
  },
  {
    name: 'send_location',
    group: 'messages',
    safety: 'write',
    summary: 'Send a geographic location pin with latitude, longitude, and optional name/address.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'to', required: true, type: 'string' },
      { name: 'latitude', required: true, type: 'number' },
      { name: 'longitude', required: true, type: 'number' },
      { name: 'name', type: 'string?' },
      { name: 'address', type: 'string?' },
    ],
    example: {
      session_id: 'sess_...',
      to: '5511999990001',
      latitude: -23.5505,
      longitude: -46.6333,
      name: 'Softagon Sistemas',
    },
  },
  {
    name: 'send_contact',
    group: 'messages',
    safety: 'write',
    summary: 'Send a contact card (vCard) built from display_name + phone_number or raw vcard.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'to', required: true, type: 'string' },
      { name: 'display_name', required: true, type: 'string' },
      { name: 'phone_number', type: 'string?' },
    ],
    example: {
      session_id: 'sess_...',
      to: '5511999990001',
      display_name: 'Suporte Softagon',
      phone_number: '5511999990002',
    },
  },
  {
    name: 'edit_message',
    group: 'messages',
    safety: 'write',
    summary: 'Edit the text of a previously sent WhatsApp message by external message_id.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'chat_jid', required: true, type: 'string' },
      { name: 'message_id', required: true, type: 'string' },
      { name: 'text', required: true, type: 'string' },
    ],
    example: {
      session_id: 'sess_...',
      chat_jid: '5511999990001@s.whatsapp.net',
      message_id: '3EB0...',
      text: 'Texto corrigido',
    },
  },
  {
    name: 'revoke_message',
    group: 'messages',
    safety: 'write',
    summary: 'Delete/revoke a previously sent WhatsApp message for everyone.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'chat_jid', required: true, type: 'string' },
      { name: 'message_id', required: true, type: 'string' },
    ],
    example: {
      session_id: 'sess_...',
      chat_jid: '5511999990001@s.whatsapp.net',
      message_id: '3EB0...',
    },
  },
  {
    name: 'mark_read',
    group: 'messages',
    safety: 'write',
    summary: 'Mark inbound messages in a chat as read (sends blue-tick receipts).',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'chat_jid', required: true, type: 'string' },
      { name: 'message_ids', type: 'string[]?' },
    ],
    example: { session_id: 'sess_...', chat_jid: '5511999990001@s.whatsapp.net' },
  },

  // Contacts & groups (9)
  {
    name: 'list_contacts',
    group: 'contacts',
    safety: 'read',
    summary: 'List or search saved WhatsApp contacts synced in SQLite (full_name, push_name, phone, JID, LID).',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'query', type: 'string?' },
      { name: 'limit', type: 'number?' },
    ],
    example: { session_id: 'sess_...', query: 'Maria', limit: 25 },
  },
  {
    name: 'save_contact',
    group: 'contacts',
    safety: 'write',
    summary: 'Save or update a contact full_name/first_name in WhatsApp address book and local SQLite.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'jid_or_phone', required: true, type: 'string' },
      { name: 'full_name', type: 'string?' },
      { name: 'first_name', type: 'string?' },
    ],
    example: { session_id: 'sess_...', jid_or_phone: '5511999990001', full_name: 'Maria Silva' },
  },
  {
    name: 'sync_contacts',
    group: 'contacts',
    safety: 'write',
    summary: 'Force a full WhatsApp address-book sync and message-history backfill into local SQLite.',
    params: [{ name: 'session_id', required: true, type: 'string' }],
    example: { session_id: 'sess_...' },
  },
  {
    name: 'get_contact',
    group: 'contacts',
    safety: 'read',
    summary: 'Resolve a @lid, JID, or phone number into canonical phone_number, jid, lid, and push_name.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'jid_or_phone', required: true, type: 'string' },
    ],
    example: { session_id: 'sess_...', jid_or_phone: '5511999990001' },
  },
  {
    name: 'check_whatsapp',
    group: 'contacts',
    safety: 'read',
    summary: 'Check whether a list of phone numbers are registered on WhatsApp (and if business accounts).',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'phones', required: true, type: 'string[]' },
    ],
    example: { session_id: 'sess_...', phones: ['5511999990001', '5511999990002'] },
  },
  {
    name: 'get_profile_picture',
    group: 'contacts',
    safety: 'read',
    summary: 'Get the profile picture URL for a contact JID, @lid, phone number, or group.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'jid_or_phone', required: true, type: 'string' },
      { name: 'preview', type: 'boolean?' },
    ],
    example: { session_id: 'sess_...', jid_or_phone: '5511999990001', preview: true },
  },
  {
    name: 'subscribe_presence',
    group: 'contacts',
    safety: 'write',
    summary: 'Subscribe to a contact presence updates so chat.presence webhooks are delivered.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'jid', required: true, type: 'string' },
    ],
    example: { session_id: 'sess_...', jid: '5511999990001@s.whatsapp.net' },
  },
  {
    name: 'list_groups',
    group: 'contacts',
    safety: 'read',
    summary: 'List all WhatsApp groups the session participates in with subject and participant counts.',
    params: [{ name: 'session_id', required: true, type: 'string' }],
    example: { session_id: 'sess_...' },
  },
  {
    name: 'get_group_info',
    group: 'contacts',
    safety: 'read',
    summary: 'Get metadata (subject, participants, admins) for a specific group JID.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'group_jid', required: true, type: 'string' },
    ],
    example: { session_id: 'sess_...', group_jid: '120363000000000000@g.us' },
  },

  // Administration / Guarded (2)
  {
    name: 'logout_session',
    group: 'admin',
    safety: 'guarded',
    summary: 'Destructive: disconnect and unlink a WhatsApp session. Requires MCP_ALLOW_DESTRUCTIVE=true and confirm=true.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'confirm', required: true, type: 'boolean' },
    ],
    example: { session_id: 'sess_...', confirm: true },
  },
  {
    name: 'delete_session',
    group: 'admin',
    safety: 'guarded',
    summary: 'Destructive: permanently delete a disconnected session. Requires MCP_ALLOW_DESTRUCTIVE=true and confirm=true.',
    params: [
      { name: 'session_id', required: true, type: 'string' },
      { name: 'confirm', required: true, type: 'boolean' },
    ],
    example: { session_id: 'sess_...', confirm: true },
  },
];

const { t, locale } = useI18n();
const { apiKey } = useAuth();

const filter = ref('');
const selectedName = ref<string>(MCP_TOOLS[0].name);
const setupTab = ref<'http' | 'docker' | 'binary'>('http');
const revealKey = ref(false);
const copiedKey = ref<string | null>(null);

const mcpHost = computed(() => {
  if (typeof window === 'undefined') return '127.0.0.1';
  return window.location.hostname || '127.0.0.1';
});

const mcpHttpUrl = computed(() => `http://${mcpHost.value}:8091/mcp`);
const displayedKey = computed(() =>
  revealKey.value && apiKey.value ? apiKey.value : '<YOUR_RELAY_API_KEY>',
);

const githubMcpDocsUrl = computed(
  () =>
    `https://github.com/SoftagonSistemas/whatsapp-gateway-relay-softagon/blob/main/docs/${docsLocale(locale.value)}/README.md#mcp-server-for-ai-agents`,
);

const filteredTools = computed(() => {
  const q = normalizeText(filter.value.trim());
  if (!q) return MCP_TOOLS;
  return MCP_TOOLS.filter((tool) =>
    normalizeText(`${tool.name} ${tool.summary} ${tool.group}`).includes(q),
  );
});

const groupedTools = computed(() => {
  const order: ToolGroupKey[] = ['sessions', 'messages', 'contacts', 'admin'];
  return order
    .map((key) => ({
      key,
      title: t(`mcpReference.groups.${key}`),
      items: filteredTools.value.filter((tool) => tool.group === key),
    }))
    .filter((g) => g.items.length > 0);
});

const selectedTool = computed(
  () => MCP_TOOLS.find((x) => x.name === selectedName.value) ?? filteredTools.value[0] ?? null,
);

const setupSnippet = computed(() => {
  if (setupTab.value === 'http') {
    return JSON.stringify(
      {
        mcpServers: {
          'softagon-relay': {
            type: 'http',
            url: mcpHttpUrl.value,
            headers: {
              Authorization: `Bearer ${displayedKey.value}`,
            },
          },
        },
      },
      null,
      2,
    );
  }
  if (setupTab.value === 'docker') {
    return JSON.stringify(
      {
        mcpServers: {
          'softagon-relay': {
            command: 'docker',
            args: ['exec', '-i', 'softagon-relay', 'softagon-relay', 'mcp', '--stdio'],
          },
        },
      },
      null,
      2,
    );
  }
  return JSON.stringify(
    {
      mcpServers: {
        'softagon-relay': {
          command: 'softagon-relay',
          args: ['mcp', '--stdio'],
          env: {
            DATA_DIR: '/var/lib/softagon-relay',
            RELAY_API_KEY: displayedKey.value,
          },
        },
      },
    },
    null,
    2,
  );
});

const exampleJson = computed(() =>
  selectedTool.value ? JSON.stringify(selectedTool.value.example, null, 2) : '{}',
);

async function copyText(text: string, id: string) {
  try {
    await navigator.clipboard.writeText(text);
    copiedKey.value = id;
    window.setTimeout(() => {
      if (copiedKey.value === id) copiedKey.value = null;
    }, 1800);
  } catch {
    // ignore clipboard errors
  }
}

function safetyLabel(safety: ToolSafety): string {
  if (safety === 'read') return t('mcpReference.safetyRead');
  if (safety === 'write') return t('mcpReference.safetyWrite');
  return t('mcpReference.safetyGuarded');
}
</script>

<template>
  <TopBar />

  <div class="mcp-shell">
    <aside class="mcp-side" :aria-label="t('mcpReference.title')">
      <label for="mcp-filter" class="sr">{{ t('mcpReference.filter') }}</label>
      <input
        id="mcp-filter"
        v-model="filter"
        type="text"
        class="inp side-filter"
        :placeholder="t('mcpReference.filter')"
      />

      <div class="spec-box">
        <div class="spec-head">
          <span class="spec-title">{{ t('mcpReference.quickDocs') }}</span>
          <button
            type="button"
            class="spec-copy"
            :title="t('mcpReference.copyEndpoint')"
            @click="copyText(mcpHttpUrl, 'endpoint')"
          >
            <Check v-if="copiedKey === 'endpoint'" :size="12" aria-hidden="true" />
            <Copy v-else :size="12" aria-hidden="true" />
            <span>{{ copiedKey === 'endpoint' ? t('connect.copied') : t('mcpReference.copyEndpoint') }}</span>
          </button>
        </div>
        <div class="spec-links">
          <router-link to="/api" class="spec-pill">
            <Code2 :size="12" aria-hidden="true" />
            <span>{{ t('mcpReference.openApi') }}</span>
          </router-link>
          <a :href="githubMcpDocsUrl" target="_blank" rel="noopener" class="spec-pill">
            <span>{{ t('mcpReference.fullGuide') }}</span>
            <ExternalLink :size="11" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div v-if="groupedTools.length === 0" class="side-msg">
        {{ t('mcpReference.noMatch') }}
      </div>
      <div v-else class="side-groups">
        <div v-for="g in groupedTools" :key="g.key" class="side-group">
          <div class="group-title">{{ g.title }}</div>
          <button
            v-for="tool in g.items"
            :key="tool.name"
            type="button"
            class="tool-btn hov"
            :class="{ active: selectedTool?.name === tool.name }"
            @click="selectedName = tool.name"
          >
            <span class="safety-dot" :class="`s-${tool.safety}`" aria-hidden="true"></span>
            <span class="tool-name mono">{{ tool.name }}</span>
          </button>
        </div>
      </div>
    </aside>

    <main class="mcp-main">
      <!-- Header + Quick Setup -->
      <section class="mcp-card">
        <div class="mcp-hero">
          <div>
            <div class="hero-title-row">
              <Cpu :size="20" aria-hidden="true" style="color: var(--accent)" />
              <h1 class="mcp-h1">{{ t('mcpReference.title') }}</h1>
              <span class="badge-pill cyan mono">{{ t('mcpReference.badge') }}</span>
            </div>
            <p class="mcp-sub">{{ t('mcpReference.subtitle') }}</p>
          </div>
        </div>

        <div class="setup-bar">
          <div class="setup-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              :aria-selected="setupTab === 'http'"
              class="setup-tab"
              :class="{ active: setupTab === 'http' }"
              @click="setupTab = 'http'"
            >
              {{ t('mcpReference.tabHttp') }}
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="setupTab === 'docker'"
              class="setup-tab"
              :class="{ active: setupTab === 'docker' }"
              @click="setupTab = 'docker'"
            >
              {{ t('mcpReference.tabDocker') }}
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="setupTab === 'binary'"
              class="setup-tab"
              :class="{ active: setupTab === 'binary' }"
              @click="setupTab = 'binary'"
            >
              {{ t('mcpReference.tabBinary') }}
            </button>
          </div>

          <div class="setup-actions">
            <button
              v-if="setupTab !== 'docker'"
              type="button"
              class="btn btn-sm"
              @click="revealKey = !revealKey"
            >
              <EyeOff v-if="revealKey" :size="14" aria-hidden="true" />
              <Eye v-else :size="14" aria-hidden="true" />
              <span>{{ revealKey ? t('mcpReference.hideKey') : t('mcpReference.showKey') }}</span>
            </button>
            <button
              type="button"
              class="btn btn-sm"
              @click="copyText(setupSnippet, 'setup')"
            >
              <Check v-if="copiedKey === 'setup'" :size="14" aria-hidden="true" />
              <Copy v-else :size="14" aria-hidden="true" />
              <span>{{ copiedKey === 'setup' ? t('connect.copied') : t('apiReference.copy') }}</span>
            </button>
          </div>
        </div>

        <pre class="code-block"><code>{{ setupSnippet }}</code></pre>
        <p class="env-note">
          <Terminal :size="14" aria-hidden="true" style="flex: none; margin-top: 2px" />
          <span>{{ t('mcpReference.envNote') }}</span>
        </p>
      </section>

      <!-- Selected Tool Details -->
      <section v-if="selectedTool" class="mcp-card">
        <div class="tool-detail-head">
          <div class="tool-detail-title">
            <code class="mono tool-detail-name">{{ selectedTool.name }}</code>
            <span
              class="badge-pill"
              :class="
                selectedTool.safety === 'read'
                  ? 'cyan'
                  : selectedTool.safety === 'write'
                    ? 'amber'
                    : 'danger'
              "
            >
              <ShieldAlert v-if="selectedTool.safety === 'guarded'" :size="12" aria-hidden="true" />
              <Lock v-else-if="selectedTool.safety === 'write'" :size="12" aria-hidden="true" />
              <span>{{ safetyLabel(selectedTool.safety) }}</span>
            </span>
          </div>
          <button
            type="button"
            class="btn btn-sm"
            @click="copyText(selectedTool.name, 'tool-name')"
          >
            <Check v-if="copiedKey === 'tool-name'" :size="14" aria-hidden="true" />
            <Copy v-else :size="14" aria-hidden="true" />
            <span>{{ copiedKey === 'tool-name' ? t('connect.copied') : t('apiReference.copy') }}</span>
          </button>
        </div>

        <p class="tool-summary">{{ selectedTool.summary }}</p>

        <div class="section-block">
          <h2 class="sec-h2">{{ t('mcpReference.params') }}</h2>
          <p v-if="selectedTool.params.length === 0" class="muted-text">
            {{ t('mcpReference.noParams') }}
          </p>
          <div v-else class="param-list">
            <div v-for="p in selectedTool.params" :key="p.name" class="param-row">
              <code class="mono param-name">{{ p.name }}</code>
              <span class="mono param-type">{{ p.type }}</span>
              <span v-if="p.required" class="badge-pill orange">{{ t('apiReference.required') }}</span>
            </div>
          </div>
        </div>

        <div class="section-block">
          <div class="sec-head-row">
            <h2 class="sec-h2">{{ t('mcpReference.exampleArgs') }}</h2>
            <button
              type="button"
              class="btn btn-sm"
              @click="copyText(exampleJson, 'example')"
            >
              <Check v-if="copiedKey === 'example'" :size="14" aria-hidden="true" />
              <Copy v-else :size="14" aria-hidden="true" />
              <span>{{ copiedKey === 'example' ? t('connect.copied') : t('apiReference.copy') }}</span>
            </button>
          </div>
          <pre class="code-block"><code>{{ exampleJson }}</code></pre>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.mcp-shell {
  flex: 1;
  display: grid;
  grid-template-columns: 300px 1fr;
  min-height: 0;
}

.mcp-side {
  border-right: 1px solid var(--border);
  background: var(--sunken);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  max-height: calc(100vh - 67px);
}

.side-filter {
  width: 100%;
  height: 38px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font: 500 13px 'Montserrat', sans-serif;
}

.spec-box {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.spec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.spec-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}

.spec-copy {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: transparent;
  color: var(--accent);
  font: 600 11.5px 'Montserrat', sans-serif;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 5px;
}

.spec-links {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.spec-pill {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--sunken);
  color: var(--text-2);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.spec-pill:hover {
  border-color: var(--sel-border);
  color: var(--text);
}

.side-groups {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.side-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.group-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--muted);
  padding: 4px 6px;
}

.tool-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-2);
  text-align: left;
  cursor: pointer;
}

.tool-btn.active {
  background: var(--sel);
  border-color: var(--sel-border);
  color: var(--text);
}

.tool-name {
  font-size: 12.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.safety-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}

.safety-dot.s-read {
  background: var(--accent);
}

.safety-dot.s-write {
  background: var(--amber);
}

.safety-dot.s-guarded {
  background: var(--danger);
}

.side-msg {
  font-size: 13px;
  color: var(--muted);
  padding: 8px 4px;
}

.mcp-main {
  padding: 24px 28px 56px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
  max-width: 960px;
}

.mcp-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.hero-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.mcp-h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
}

.mcp-sub {
  margin: 8px 0 0;
  font-size: 13.5px;
  color: var(--muted);
  line-height: 1.55;
}

.setup-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.setup-tabs {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: var(--sunken);
  border: 1px solid var(--border);
}

.setup-tab {
  border: 0;
  background: transparent;
  color: var(--muted);
  font: 700 12px 'Montserrat', sans-serif;
  padding: 6px 11px;
  border-radius: 7px;
  cursor: pointer;
}

.setup-tab.active {
  background: var(--sel);
  color: var(--text);
}

.setup-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-sm {
  min-height: 32px;
  padding: 0 10px;
  font-size: 12px;
}

.env-note {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.5;
}

.tool-detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.tool-detail-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.tool-detail-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
}

.tool-summary {
  margin: 0;
  font-size: 14px;
  color: var(--text-2);
  line-height: 1.55;
}

.section-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sec-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.sec-h2 {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--muted);
}

.muted-text {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
}

.param-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.param-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--sunken);
  border: 1px solid var(--border);
  flex-wrap: wrap;
}

.param-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
}

.param-type {
  font-size: 12px;
  color: var(--muted);
}

@media (max-width: 860px) {
  .mcp-shell {
    grid-template-columns: 1fr;
  }
  .mcp-side {
    max-height: none;
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }
  .mcp-main {
    padding: 18px 14px 48px;
  }
}
</style>
