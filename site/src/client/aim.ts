/**
 * A demo mouse pointer in some parts of the home page: it glides to what that part is showing right now and presses it,
 * so a visitor's eye follows the story.
 * - Comparison: the numbered mark that is lit (vs.ts sets data-on).
 * - Foundation: the number of the lit card (hub.ts sets data-on).
 * - How it works: the dot of the current step (board-life.ts sets .is-current).
 * - Start: the "Copy the message" button, pressed now and then.
 * - What you can build: the three tabs, one after another every few seconds, and it really presses them, until the
 *   visitor presses something in the part themself.
 * The pointer is drawn once per part ([data-aim] on the part's column) and moved with a transform, so nothing reflows.
 * Not for a visitor who asked for less motion.
 */
import { all } from './dom.ts'

type Find = (root: HTMLElement) => Element | null | undefined

const finders: Record<string, Find> = {
  vs: (root) => {
    const side = root.querySelector<HTMLElement>('.vs-side.is-good[data-on]') ?? root.querySelector<HTMLElement>('.vs-side[data-on]')
    return side?.querySelector(`.dash [data-n="${side.dataset['on']}"] > .vs-pin`)
  },
  hub: (root) => root.querySelector(`.fd-card[data-n="${root.dataset['on'] ?? '1'}"] .fd-card-head b`),
  path: (root) => root.querySelector('.path-stop.is-current .path-dot') ?? root.querySelector('.path-dot'),
  copy: (root) => root.querySelector('.start-copy'),
  tabs: (root) => {
    const tabs = all<HTMLElement>('[data-kind-tab]', root)
    return tabs[Math.floor(Date.now() / TAB_EVERY) % tabs.length]
  },
}

/** What the pointer does when it has landed, besides the press it always shows. */
const acts: Record<string, (target: Element, root: HTMLElement) => void> = {
  tabs: (target, root) => {
    if (root.dataset['touched'] !== 'yes') (target as HTMLElement).click()
  },
}

const LOOK = 350
const TAB_EVERY = 4500
const PRESS_EVERY = 3200

export function initAim(signal: AbortSignal): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const root of all<HTMLElement>('[data-aim]')) {
    const find = finders[root.dataset['aim'] ?? '']
    if (!find) continue
    const arrow = document.createElement('span')
    arrow.className = 'aim'
    arrow.setAttribute('aria-hidden', 'true')
    arrow.innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M5 3l14 8-6.2 1.6L9.6 19z" fill="#f1ede7" stroke="#141413" stroke-width="1.4" stroke-linejoin="round"/></svg>'
    root.append(arrow)
    let timer = 0
    let shown = false
    let last: Element | null = null
    let still = 0
    const press = (): void => {
      arrow.classList.remove('is-press')
      void arrow.offsetWidth
      arrow.classList.add('is-press')
    }
    // Looks often, moves only when the part shows something new, so the pointer keeps pace with the walk of the part;
    // on a target that stays (the copy button) it presses again every few seconds.
    const move = (): void => {
      const target = find(root)
      if (!target) return
      if (target === last) {
        still += LOOK
        if (still >= PRESS_EVERY) {
          still = 0
          press()
        }
        return
      }
      last = target
      still = 0
      const box = root.getBoundingClientRect()
      const aim = target.getBoundingClientRect()
      // The tip of the arrow lands a little inside the target, the way a hand points at something.
      const x = aim.left - box.left + aim.width * 0.55
      const y = aim.top - box.top + aim.height * 0.6
      arrow.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
      if (!shown) {
        shown = true
        arrow.classList.add('is-on')
      }
      window.setTimeout(() => {
        press()
        acts[root.dataset['aim'] ?? '']?.(target, root)
      }, 750)
    }
    root.addEventListener(
      'pointerdown',
      (event) => {
        if (event.isTrusted) root.dataset['touched'] = 'yes'
      },
      { signal },
    )
    const start = (): void => {
      if (timer) return
      move()
      timer = window.setInterval(move, LOOK)
    }
    const stop = (): void => {
      clearInterval(timer)
      timer = 0
    }
    const watcher = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()), { threshold: 0.25 })
    watcher.observe(root)
    signal.addEventListener('abort', () => {
      stop()
      watcher.disconnect()
      arrow.remove()
    })
  }
}
