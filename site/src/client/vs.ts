import { all } from './dom.ts'

/**
 * The two windows of "Why not just ask an AI?": each note under a window, its numbered mark and the part it points at
 * light together (data-on on the window's figure; the CSS is in home9/compare-pic.css).
 * - While the windows are on screen they walk through 1, 2, 3 by themselves, the two sides together.
 * - Pointing at, tapping or tabbing to a note, a mark or a part lights that one and stops the walk until you leave.
 * With less motion nothing walks by itself, but pointing and tapping still light the parts.
 */
export function initVs(signal: AbortSignal): void {
  const sides = all<HTMLElement>('[data-vs]')
  if (sides.length === 0) return
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches

  let at = 1
  let held = false
  let timer = 0
  const show = (n: number, only?: HTMLElement): void => {
    for (const side of sides) {
      if (!only || side === only) side.dataset['on'] = String(n)
      else delete side.dataset['on']
    }
  }
  const walk = (): void => {
    if (held) return
    at = (at % 3) + 1
    show(at)
  }
  const start = (): void => {
    if (quiet || timer) return
    show(at)
    timer = window.setInterval(walk, 2200)
  }
  const stop = (): void => {
    clearInterval(timer)
    timer = 0
  }

  for (const side of sides) {
    const pick = (event: Event): void => {
      const target = (event.target as Element | null)?.closest<HTMLElement>('[data-n]')
      if (!target || !side.contains(target)) return
      held = true
      at = Number(target.dataset['n'])
      show(at, side)
    }
    const release = (): void => {
      held = false
      if (quiet) delete side.dataset['on']
      else show(at)
    }
    side.addEventListener('pointerover', pick, { signal })
    side.addEventListener('focusin', pick, { signal })
    side.addEventListener('click', pick, { signal })
    side.addEventListener('pointerleave', release, { signal })
    side.addEventListener('focusout', release, { signal })
  }

  const watcher = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) start()
      else stop()
    },
    { threshold: 0.2 },
  )
  watcher.observe(sides[0]!.parentElement ?? sides[0]!)
  signal.addEventListener('abort', () => {
    stop()
    watcher.disconnect()
  })
}
