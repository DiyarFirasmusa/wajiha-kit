import { all } from './dom.ts'

/**
 * Tabs that walk by themselves ([data-walk] on a [data-kinds] root, whose tabs tabs.ts drives): while the part is on
 * screen the next tab is picked every few seconds, and .is-walking lets the CSS draw the timer on the picked tab.
 * The first press, key or tap inside the part stops the walk for good, so it never takes a tab away from a reader.
 * Nothing walks for a visitor who asked for less motion.
 */
const STEP = 4500

export function initWalk(signal: AbortSignal): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const root of all<HTMLElement>('[data-walk]')) {
    const tabs = all<HTMLButtonElement>('[data-kind-tab]', root)
    if (tabs.length < 2) continue
    let timer = 0
    let done = false
    const next = (): void => {
      const at = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true')
      tabs[(at + 1) % tabs.length]?.click()
      // The timer restarts on the new tab.
      root.classList.remove('is-walking')
      void root.offsetWidth
      root.classList.add('is-walking')
    }
    const start = (): void => {
      if (done || timer) return
      root.classList.add('is-walking')
      timer = window.setInterval(next, STEP)
    }
    const stop = (): void => {
      clearInterval(timer)
      timer = 0
      root.classList.remove('is-walking')
    }
    const end = (event: Event): void => {
      if (!event.isTrusted) return
      done = true
      stop()
    }
    root.addEventListener('pointerdown', end, { signal })
    root.addEventListener('keydown', end, { signal })
    const watcher = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()), { threshold: 0.35 })
    watcher.observe(root)
    signal.addEventListener('abort', () => {
      stop()
      watcher.disconnect()
    })
  }
}
