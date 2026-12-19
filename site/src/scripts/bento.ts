function showToast(message: string) {
  const el = document.getElementById('toast')
  if (!el) return
  el.textContent = message
  el.classList.add('show')
  window.clearTimeout((window as unknown as { __toastTimer?: number }).__toastTimer)
  ;(window as unknown as { __toastTimer?: number }).__toastTimer = window.setTimeout(() => {
    el.classList.remove('show')
  }, 2200)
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
const cards = document.querySelectorAll<HTMLElement>('.bento-card')
cards.forEach((card) => {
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

// Prompt presets tabs
const promptEl = document.getElementById('active-prompt-text')
const promptHintEl = document.getElementById('active-prompt-hint')
const promptLabelEl = document.getElementById('active-prompt-label')
let currentPromptText = promptEl?.textContent ?? ''

wireTabs('prompt', (target, btn) => {
  const source = document.querySelector<HTMLTemplateElement>(`#prompt-tpl-${target}`)
  if (!source || !promptEl) return
  currentPromptText = source.content.textContent?.trim() ?? ''
  promptEl.textContent = currentPromptText
  if (promptHintEl) promptHintEl.textContent = btn.dataset.hint ?? ''
  if (promptLabelEl) promptLabelEl.textContent = `prompt-${target}.md`
})

// Console screenshot tabs
const previewImg = document.getElementById('console-preview-img') as HTMLImageElement | null
const previewCaption = document.getElementById('console-preview-caption')
wireTabs('console', (target, btn) => {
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
      text = currentPromptText
      label = 'AI install prompt'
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

    if (!text) return
    const ok = await copyText(text, label)
    if (!ok) return

    const orig = btn.dataset.origLabel ?? btn.textContent
    btn.dataset.origLabel = orig ?? ''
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
