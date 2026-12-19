function showToast(message: string) {
  const el = document.getElementById('toast')
  if (!el) return
  el.textContent = message
  el.classList.add('show')
  window.clearTimeout((window as unknown as { __toastTimer?: number }).__toastTimer)
  ;(window as unknown as { __toastTimer?: number }).__toastTimer = window.setTimeout(() => {
    el.classList.remove('show')
  }, 2400)
}

async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    showToast(`${label} copied to clipboard`)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    if (ok) showToast(`${label} copied to clipboard`)
    return ok
  }
}

function getPromptText(id: string): string {
  const tpl = document.querySelector<HTMLTemplateElement>(`#prompt-tpl-${id}`)
  return tpl?.content.textContent?.trim() ?? ''
}

// Theme toggle
const themeBtn = document.getElementById('theme-toggle')
themeBtn?.addEventListener('click', () => {
  const root = document.documentElement
  const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'
  root.setAttribute('data-theme', next)
  try {
    localStorage.setItem('softagon-relay-theme', next)
  } catch {}
})

// Subtle Bento spotlight hover effect
document.querySelectorAll<HTMLElement>('.bento-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    card.style.setProperty('--my', `${e.clientY - rect.top}px`)
  })
})

// Generic tab switcher controller
function wireTabs(group: string, onSwitch: (panelId: string, btn: HTMLButtonElement) => void) {
  const buttons = document.querySelectorAll<HTMLButtonElement>(`[data-tab-group="${group}"]`)
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tabTarget
      if (!target) return
      buttons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)))
      onSwitch(target, btn)
    })
  })
}

// Active prompt state (synced across hero split button, top card, and preview)
let activePromptId = 'chatgpt'
const previewPromptEl = document.getElementById('active-prompt-text')
const previewPromptLabel = document.getElementById('active-prompt-label')

function selectPrompt(id: string) {
  const text = getPromptText(id)
  if (!text) return ''
  activePromptId = id
  if (previewPromptEl) previewPromptEl.textContent = text
  if (previewPromptLabel) previewPromptLabel.textContent = `prompt-${id}.md`
  return text
}

// Split copy dropdown menus
function closeAllMenus() {
  document.querySelectorAll<HTMLElement>('.split-menu.open').forEach((menu) => {
    menu.classList.remove('open')
  })
  document.querySelectorAll<HTMLButtonElement>('[data-menu-toggle]').forEach((btn) => {
    btn.setAttribute('aria-expanded', 'false')
  })
}

document.querySelectorAll<HTMLButtonElement>('[data-menu-toggle]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation()
    const menuId = btn.dataset.menuToggle
    const menu = menuId ? document.getElementById(menuId) : null
    if (!menu) return
    const willOpen = !menu.classList.contains('open')
    closeAllMenus()
    if (willOpen) {
      menu.classList.add('open')
      btn.setAttribute('aria-expanded', 'true')
    }
  })
})

document.addEventListener('click', () => closeAllMenus())
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllMenus()
})

// Dropdown menu items (Copy for ChatGPT / Claude / Cursor / Grok Bot / SKILL.md URL)
document.querySelectorAll<HTMLButtonElement>('[data-prompt-pick]').forEach((item) => {
  item.addEventListener('click', async () => {
    const id = item.dataset.promptPick ?? 'chatgpt'
    const label = item.dataset.copyLabel ?? 'Prompt'
    const text = selectPrompt(id)
    closeAllMenus()
    if (text) await copyText(text, label)
  })
})

// Console screenshot tabs
const previewImg = document.getElementById('console-preview-img') as HTMLImageElement | null
const previewCaption = document.getElementById('console-preview-caption')
wireTabs('console', (_target, btn) => {
  if (!previewImg) return
  previewImg.src = btn.dataset.src ?? previewImg.src
  previewImg.alt = btn.dataset.alt ?? previewImg.alt
  if (previewCaption) previewCaption.textContent = btn.dataset.caption ?? ''
})

// MCP transport snippet tabs
const mcpCodeEl = document.getElementById('active-mcp-code')
const mcpNoteEl = document.getElementById('active-mcp-note')
const mcpLabelEl = document.getElementById('active-mcp-label')
let currentMcpCode = mcpCodeEl?.textContent ?? ''

wireTabs('mcp', (target, btn) => {
  const source = document.querySelector<HTMLTemplateElement>(`#mcp-tpl-${target}`)
  if (!source || !mcpCodeEl) return
  currentMcpCode = source.content.textContent?.trim() ?? ''
  mcpCodeEl.textContent = currentMcpCode
  if (mcpNoteEl) mcpNoteEl.textContent = btn.dataset.note ?? ''
  if (mcpLabelEl) mcpLabelEl.textContent = btn.dataset.filename ?? 'mcp.json'
})

// Copy actions
document.querySelectorAll<HTMLButtonElement>('[data-copy-action]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const action = btn.dataset.copyAction
    let text = ''
    let label = 'Snippet'

    if (action === 'prompt') {
      const targetId = btn.dataset.promptId ?? activePromptId
      text = selectPrompt(targetId)
      label = btn.dataset.copyLabel ?? 'Setup prompt'
    } else if (action === 'mcp') {
      text = currentMcpCode
      label = 'MCP config'
    } else if (action === 'docker') {
      text = btn.dataset.copyText ?? ''
      label = 'Docker command'
    } else {
      text = btn.dataset.copyText ?? ''
      label = btn.dataset.copyLabel ?? 'Text'
    }

    closeAllMenus()
    if (!text) return
    const ok = await copyText(text, label)
    if (!ok) return

    const span = btn.querySelector('.btn-label')
    if (span) {
      const prev = span.textContent
      span.textContent = 'Copied!'
      window.setTimeout(() => {
        span.textContent = prev
      }, 1600)
    }
  })
})

// WebMCP (experimental browser agent tools): register read-only discovery helpers
interface WebMcpTool {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  execute: (input?: Record<string, unknown>) => Promise<unknown> | unknown
}

const modelContext = (
  navigator as unknown as { modelContext?: { registerTool?: (tool: WebMcpTool) => void } }
).modelContext

if (modelContext?.registerTool) {
  modelContext.registerTool({
    name: 'get_install_prompt',
    description:
      'Return the safe, ready-to-paste Softagon Relay setup prompt for ChatGPT, Claude, Cursor/Codex, or Grok Bot.',
    inputSchema: {
      type: 'object',
      properties: {
        assistant: {
          type: 'string',
          enum: ['chatgpt', 'claude', 'cursor', 'grok'],
          description: 'Target AI assistant preset.',
        },
      },
    },
    execute: (input) => {
      const id = String(input?.assistant ?? 'chatgpt')
      return {
        assistant: id,
        skillUrl: 'https://relay.softagon.app/skill.md',
        prompt: getPromptText(id) || getPromptText('chatgpt'),
      }
    },
  })

  modelContext.registerTool({
    name: 'get_agent_discovery_urls',
    description: 'List machine-readable discovery endpoints for Softagon Relay.',
    inputSchema: { type: 'object', properties: {} },
    execute: () => ({
      skill: 'https://relay.softagon.app/skill.md',
      agentSkillsIndex: 'https://relay.softagon.app/.well-known/agent-skills/index.json',
      mcpServerCard: 'https://relay.softagon.app/.well-known/mcp/server-card.json',
      llmsTxt: 'https://relay.softagon.app/llms.txt',
      llmsFullTxt: 'https://relay.softagon.app/llms-full.txt',
      markdownPage: 'https://relay.softagon.app/index.md',
    }),
  })
}
