import { all } from './dom.ts'

/**
 * "Without the kit / With the kit" switch over a set of cards ([data-sides] holds data-side="bad" or "good"; the CSS
 * shows each card as it is on that side). While the part is on screen it flips by itself every few seconds, so the
 * visitor sees both; once the visitor presses a side, it stays where they put it. With less motion it does not flip.
 */
const EVERY = 3600

export function initSides(signal: AbortSignal): void {
  for (const root of all<HTMLElement>('[data-sides]')) {
    const buttons = all<HTMLButtonElement>('[data-side-to]', root)
    if (buttons.length === 0) continue
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
    let timer = 0
    let chosen = false
    const set = (side: string): void => {
      root.dataset['side'] = side
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset['sideTo'] === side))
    }
    set(root.dataset['side'] ?? 'good')
    for (const button of buttons) {
      button.addEventListener(
        'click',
        () => {
          chosen = true
          stop()
          set(button.dataset['sideTo'] ?? 'good')
        },
        { signal },
      )
    }
    const start = (): void => {
      if (quiet || chosen || timer) return
      set('bad')
      timer = window.setInterval(() => set(root.dataset['side'] === 'bad' ? 'good' : 'bad'), EVERY)
    }
    const stop = (): void => {
      clearInterval(timer)
      timer = 0
    }
    const watcher = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()), { threshold: 0.35 })
    watcher.observe(root)
    signal.addEventListener('abort', () => {
      stop()
      watcher.disconnect()
    })
  }
}
