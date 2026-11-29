/**
 * Selecting words answers back: when a visitor selects text in the page (a heading, a line, a command), a small
 * pill rises above the selection with "Copy"; pressing it copies the words and the pill says so, then fades.
 * The pill leaves when the selection is cleared, the page scrolls or another key is pressed. Fields and the
 * page's own copy buttons are left alone.
 */
const words = {
  ar: { copy: 'انسخ', done: 'نُسخ ✓' },
  en: { copy: 'Copy', done: 'Copied ✓' },
}

export function initSelect(signal: AbortSignal): void {
  const main = document.querySelector<HTMLElement>('main')
  if (!main) return
  const lang = document.documentElement.lang.startsWith('ar') ? 'ar' : 'en'
  const pill = document.createElement('button')
  pill.type = 'button'
  pill.className = 'select-pill'
  pill.hidden = true
  pill.innerHTML = `<i aria-hidden="true">✻</i><span></span>`
  const label = pill.querySelector('span')!
  document.body.append(pill)

  let text = ''
  const hide = (): void => {
    pill.hidden = true
    pill.classList.remove('is-done', 'is-on')
  }
  const show = (): void => {
    const selection = getSelection()
    const picked = selection?.toString().trim() ?? ''
    if (!selection || selection.rangeCount === 0 || picked.length < 2) return hide()
    const range = selection.getRangeAt(0)
    const holder = range.commonAncestorContainer instanceof Element ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement
    if (!holder || !main.contains(holder) || holder.closest('input, textarea, [contenteditable]')) return hide()
    const box = range.getBoundingClientRect()
    if (box.width === 0 && box.height === 0) return hide()
    text = picked
    label.textContent = words[lang].copy
    pill.classList.remove('is-done')
    pill.hidden = false
    pill.style.left = `${Math.round(box.left + box.width / 2)}px`
    pill.style.top = `${Math.round(box.top)}px`
    requestAnimationFrame(() => pill.classList.add('is-on'))
  }

  // The pill is placed when the hand lets go of the selection, not on every change while dragging.
  document.addEventListener('pointerup', () => setTimeout(show, 10), { signal })
  document.addEventListener(
    'keyup',
    (event) => {
      if (event.shiftKey || event.key.startsWith('Arrow')) setTimeout(show, 10)
      else if (event.key === 'Escape') hide()
    },
    { signal },
  )
  document.addEventListener('selectionchange', () => {
    if (!getSelection()?.toString().trim()) hide()
  }, { signal })
  addEventListener('scroll', hide, { passive: true, signal })
  pill.addEventListener('pointerdown', (event) => event.preventDefault(), { signal })
  pill.addEventListener(
    'click',
    async () => {
      try {
        await navigator.clipboard.writeText(text)
        label.textContent = words[lang].done
        pill.classList.add('is-done')
        setTimeout(hide, 1100)
      } catch {
        hide()
      }
    },
    { signal },
  )
  signal.addEventListener('abort', () => pill.remove())
}
