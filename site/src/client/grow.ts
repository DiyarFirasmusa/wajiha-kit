import { all } from './dom.ts'

/**
 * "A foundation you can keep building on", shown ([data-grow]): each step adds the next feature to the project in the
 * console - the ask line changes to "Add a … page", the new folder appears beside the others, the checks run again,
 * the tests count goes up and the errors stay at zero. While the part is on screen it adds a feature every few seconds
 * by itself and starts again after the last; pressing "Add a feature" adds one now and stops the walk, and "Start
 * again" puts the project back. With less motion nothing walks by itself, but the buttons still work.
 */
const EVERY = 3800

export function initGrow(signal: AbortSignal): void {
  for (const root of all<HTMLElement>('[data-grow]')) {
    const items = all<HTMLElement>('[data-feature]', root)
    const add = root.querySelector<HTMLButtonElement>('[data-grow-add]')
    const reset = root.querySelector<HTMLButtonElement>('[data-grow-reset]')
    const ask = root.querySelector<HTMLElement>('.console-ask')
    const first = Number(root.dataset['start'] ?? '2')
    if (!items.length || !add) continue
    const askText = root.dataset['ask'] ?? ''
    const askFirst = ask?.textContent ?? ''
    const tests = (n: number): number => 12 + n * 9
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches
    let count = first
    let timer = 0
    let held = false

    const paint = (fresh: HTMLElement | null): void => {
      items.forEach((item, i) => {
        item.hidden = i >= count
        item.classList.toggle('is-new', item === fresh)
      })
      const t = tests(count)
      root.querySelector('[data-stat="features"]')!.textContent = String(count)
      root.querySelector('[data-stat="tests"]')!.textContent = String(t)
      root.querySelector('[data-step="test"]')!.textContent = `${t}/${t}`
      if (ask) ask.textContent = fresh ? askText.replace('{name}', fresh.dataset['name'] ?? '') : askFirst
      add.disabled = count >= items.length
      if (reset) reset.hidden = count <= first
      // Run the checks again: the class is taken off and put back so the bars fill anew.
      root.classList.remove('is-running')
      void root.offsetWidth
      root.classList.add('is-running')
    }
    const grow = (): void => {
      if (count >= items.length) {
        count = first
        paint(null)
        return
      }
      count += 1
      paint(items[count - 1] ?? null)
    }

    add.addEventListener(
      'click',
      () => {
        held = true
        stop()
        if (count < items.length) grow()
      },
      { signal },
    )
    reset?.addEventListener(
      'click',
      () => {
        count = first
        paint(null)
        add.focus()
      },
      { signal },
    )

    const start = (): void => {
      if (quiet || held || timer) return
      timer = window.setInterval(grow, EVERY)
    }
    const stop = (): void => {
      clearInterval(timer)
      timer = 0
    }
    const watcher = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()), { threshold: 0.3 })
    watcher.observe(root)
    signal.addEventListener('abort', () => {
      stop()
      watcher.disconnect()
    })
  }
}
