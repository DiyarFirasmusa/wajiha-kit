import { all } from './dom.ts'

/**
 * "A foundation you can build on": the mark in the middle and four cards around it ([data-hub]). One card at a time is
 * lit together with its line and its block of the mark (data-on on the hub; the CSS is in home9/foundation.css).
 * - While the part is on screen the cards light 1, 2, 3, 4 by themselves.
 * - Pointing at, tapping or tabbing to a card lights it and holds it until you leave.
 * With less motion nothing walks by itself, but pointing and tapping still light a card.
 */
const STEP = 2600

export function initHub(signal: AbortSignal): void {
  for (const hub of all<HTMLElement>('[data-hub]')) {
    const cards = all<HTMLElement>('[data-n]', hub)
    if (cards.length === 0) continue
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
    let at = 1
    let held = false
    let timer = 0
    const show = (n: number | null): void => {
      if (n === null) delete hub.dataset['on']
      else hub.dataset['on'] = String(n)
    }
    const start = (): void => {
      if (quiet || timer) return
      show(at)
      timer = window.setInterval(() => {
        if (held) return
        at = (at % cards.length) + 1
        show(at)
      }, STEP)
    }
    const stop = (): void => {
      clearInterval(timer)
      timer = 0
    }
    const pick = (event: Event): void => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('[data-n]')
      if (!card || !hub.contains(card)) return
      held = true
      at = Number(card.dataset['n'])
      show(at)
    }
    const release = (): void => {
      held = false
      show(quiet ? null : at)
    }
    hub.addEventListener('pointerover', pick, { signal })
    hub.addEventListener('focusin', pick, { signal })
    hub.addEventListener('click', pick, { signal })
    hub.addEventListener('pointerleave', release, { signal })
    hub.addEventListener('focusout', release, { signal })
    const watcher = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()), { threshold: 0.25 })
    watcher.observe(hub)
    signal.addEventListener('abort', () => {
      stop()
      watcher.disconnect()
    })
  }
}
