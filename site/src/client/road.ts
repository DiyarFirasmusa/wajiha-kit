import { all } from './dom.ts'

/**
 * "How it works" in two rows of three: your three steps are joined along the top, then a line leaves each of them,
 * the three meet in a knot in the middle and part again into Claude's three windows, which are joined along the
 * bottom. A light runs the story in order: along the top, down into the knot, out to Claude's steps, along the bottom
 * (the CSS in home9/path-rich.css). Every link carries the same arrowhead. Measured from where the numbers and
 * windows really are, and drawn again on resize; on narrow screens (one column) there is no road. Drawn into
 * li.path-wave.
 */
const NS = 'http://www.w3.org/2000/svg'

interface Point {
  x: number
  y: number
}

export function initRoad(signal: AbortSignal): void {
  const path = document.querySelector<HTMLElement>('#example .path')
  const holder = path?.querySelector<HTMLElement>('.path-wave')
  if (!path || !holder) return
  const dots = all<HTMLElement>('.path-dot', path)
  const stops = all<HTMLElement>('.path-stop', path)
  if (dots.length !== 6 || stops.length !== 6) return

  const draw = (): void => {
    holder.replaceChildren()
    if (!matchMedia('(min-width: 961px)').matches) return
    const box = path.getBoundingClientRect()
    const at = dots.map((dot) => {
      const r = dot.getBoundingClientRect()
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 }
    })
    const [a, b, c, d, e, f] = at as [Point, Point, Point, Point, Point, Point]
    const capBottom = stops.slice(0, 3).map((stop) => stop.getBoundingClientRect().bottom - box.top)
    const lowTop = stops.slice(3).map((stop) => stop.querySelector('.path-picture')!.getBoundingClientRect().top - box.top)
    const leave = Math.max(...capBottom) + 10
    const arrive = Math.min(...lowTop) - 12
    const knot = { x: (a.x + c.x) / 2, y: (leave + arrive) / 2 }

    const wave = (p: Point, q: Point, up: number): string => {
      const mid = (p.x + q.x) / 2
      return `C${(p.x + mid) / 2} ${p.y + up} ${(mid + q.x) / 2} ${q.y + up} ${q.x} ${q.y}`
    }
    const into = (x: number): string => `M${x} ${leave} C${x} ${knot.y - 6} ${knot.x} ${leave + 8} ${knot.x} ${knot.y}`
    const outOf = (x: number): string => `M${knot.x} ${knot.y} C${knot.x} ${arrive - 8} ${x} ${knot.y + 6} ${x} ${arrive}`
    const parts: { d: string; phase: string }[] = [
      { d: `M${a.x} ${a.y} ${wave(a, b, -18)} ${wave(b, c, -18)}`, phase: 'top' },
      ...[a, b, c].map((p) => ({ d: into(p.x), phase: 'in' })),
      ...[d, e, f].map((p) => ({ d: outOf(p.x), phase: 'out' })),
      { d: `M${d.x} ${d.y} ${wave(d, e, 18)} ${wave(e, f, 18)}`, phase: 'bottom' },
    ]

    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('width', String(box.width))
    svg.setAttribute('height', String(box.height))
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
    svg.innerHTML = `<defs><linearGradient id="road-ink" gradientUnits="userSpaceOnUse" x1="0" y1="${leave}" x2="0" y2="${arrive}"><stop offset="0" stop-color="#d97757"/><stop offset="1" stop-color="#19abab"/></linearGradient></defs>`
    for (const part of parts) {
      for (const name of ['road-base', 'road-ink', 'road-light']) {
        const line = document.createElementNS(NS, 'path')
        line.setAttribute('d', part.d)
        line.setAttribute('class', `${name} is-${part.phase}`)
        line.setAttribute('pathLength', '1')
        svg.append(line)
      }
    }
    // The knot where your three steps hand over to Claude.
    const ring = document.createElementNS(NS, 'circle')
    ring.setAttribute('cx', String(knot.x))
    ring.setAttribute('cy', String(knot.y))
    ring.setAttribute('r', '7')
    ring.setAttribute('class', 'road-knot')
    svg.append(ring)
    // One arrowhead drawing everywhere: halfway along each row link, and where each line reaches Claude's windows.
    const pairs: [Point, Point, boolean][] = [[a, b, true], [b, c, true], [d, e, false], [e, f, false]]
    const heads = [
      ...pairs.map(([p, q, you]) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 + (you ? -13.5 : 13.5), turn: q.x < p.x ? 180 : 0, you })),
      ...[d, e, f].map((p) => ({ x: p.x, y: arrive - 2, turn: 90, you: false })),
    ]
    for (const head of heads) {
      const mark = document.createElementNS(NS, 'path')
      mark.setAttribute('d', 'M-6 -7 Q4 0 -6 7')
      mark.setAttribute('class', head.you ? 'road-head is-you' : 'road-head')
      mark.setAttribute('transform', `translate(${head.x} ${head.y}) rotate(${head.turn})`)
      svg.append(mark)
    }
    holder.append(svg)
  }

  let frame = 0
  const soon = (): void => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  draw()
  // Fonts and pictures settle after the first paint; measure again once they have.
  setTimeout(soon, 400)
  addEventListener('resize', soon, { passive: true, signal })
  // The windows grow in as the part arrives; measure once more after that.
  new IntersectionObserver(([entry], watcher) => {
    if (!entry?.isIntersecting) return
    watcher.disconnect()
    setTimeout(soon, 900)
  }).observe(path)
  signal.addEventListener('abort', () => cancelAnimationFrame(frame))
}
