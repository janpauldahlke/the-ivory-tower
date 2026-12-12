/**
 * Insert a Fundus provenance reference token into the active chat composer
 * (keeping internal src-* / pas-* IDs strictly under the hood).
 */
export function insertFundusRefInComposer(id: string, title: string): void {
  const safeTitle = title.replace(/"/g, "'").trim()
  const token = `[Source ${id} "${safeTitle}"] `
  if (typeof document !== 'undefined') {
    const el = document.querySelector<HTMLElement>('[data-composer-input]')
    if (el) {
      el.focus()
      try {
        if (
          typeof document.execCommand === 'function' &&
          document.execCommand('insertText', false, token)
        ) {
          return
        }
      } catch {
        /* fall back to value/clipboard */
      }
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
        const start = el.selectionStart ?? el.value.length
        const end = el.selectionEnd ?? el.value.length
        const nextVal = el.value.slice(0, start) + token + el.value.slice(end)
        const proto =
          el instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
        if (setter) setter.call(el, nextVal)
        else el.value = nextVal
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.setSelectionRange(start + token.length, start + token.length)
        return
      }
    }
  }
  void globalThis.navigator?.clipboard?.writeText?.(token)
}
