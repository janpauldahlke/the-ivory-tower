/**
 * Insert a Fundus provenance reference token into the active chat composer
 * and jump focus straight into the chat input so the user can type immediately.
 * Keeps internal src-* / pas-* IDs strictly under the hood.
 */

function findComposerInput(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const direct = document.querySelector<HTMLElement>('[data-composer-input]')
  if (direct) {
    if (
      direct instanceof HTMLTextAreaElement ||
      direct instanceof HTMLInputElement ||
      direct.isContentEditable
    ) {
      return direct
    }
    const nested = direct.querySelector<HTMLElement>(
      'textarea, input[type="text"], [contenteditable="true"]',
    )
    if (nested) return nested
    return direct
  }
  return (
    document.querySelector<HTMLElement>(
      'textarea[placeholder], [contenteditable="true"][role="textbox"]',
    ) ?? null
  )
}

function focusAndInsert(el: HTMLElement, token: string): boolean {
  try {
    el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  } catch {
    /* ignore in headless envs */
  }
  el.focus()

  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? el.value.length
    const needsSpaceBefore = start > 0 && !/\s$/.test(el.value.slice(0, start))
    const insertStr = needsSpaceBefore ? ` ${token}` : token
    const nextVal = el.value.slice(0, start) + insertStr + el.value.slice(end)
    const proto =
      el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    if (setter) setter.call(el, nextVal)
    else el.value = nextVal
    el.dispatchEvent(new Event('input', { bubbles: true }))
    const caret = start + insertStr.length
    el.setSelectionRange(caret, caret)
    el.focus()
    return true
  }

  try {
    if (typeof document.execCommand === 'function') {
      // Ensure caret is inside contenteditable before inserting
      const sel = typeof window !== 'undefined' ? window.getSelection?.() : null
      if (sel && (!sel.rangeCount || !el.contains(sel.anchorNode))) {
        const range = document.createRange()
        range.selectNodeContents(el)
        range.collapse(false)
        sel.removeAllRanges()
        sel.addRange(range)
      }
      if (document.execCommand('insertText', false, token)) {
        el.focus()
        return true
      }
    }
  } catch {
    /* fall through to clipboard */
  }
  return false
}

export function insertFundusRefInComposer(
  id: string,
  title: string,
  opts?: { deferMs?: number },
): void {
  const safeTitle = title.replace(/"/g, "'").trim()
  const token = `[Source ${id} "${safeTitle}"] `

  const run = () => {
    const el = findComposerInput()
    if (el && focusAndInsert(el, token)) return
    void globalThis.navigator?.clipboard?.writeText?.(token)
  }

  if (opts?.deferMs && opts.deferMs > 0) {
    setTimeout(run, opts.deferMs)
  } else {
    run()
  }
}
