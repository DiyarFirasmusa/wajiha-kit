import { all } from './dom.ts'

/**
 * "How it works" in two rows of three, joined by ONE line that is never cut (owner's drawing): it starts at a dot
 * before your first step, runs through your three steps, turns round the end of the last one's words, runs back under
 * them, goes down the lane between Claude's second and third windows, under the windows into the first one's number, and on through
 * Claude's steps to an arrowhead. The colour turns from yours (orange) to Claude's (teal) on the way down. The line
 * draws itself as the page scrolls (owner: not all at once), and each arrowhead and number lights as the line reaches
 * it; once it is whole, an arrow walks it (the CSS in home9/path-rich.css). Measured from where the numbers, words and windows
 * really are, and drawn again on resize; on narrow screens (one column) there is no road. Drawn into li.path-wave.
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

  // What the scroll moves, filled by draw(): the coloured line, and where along it (0..1) each arrowhead and number sits.
  let ink: SVGPathElement | null = null
  let marks: { el: Element; at: number }[] = []
  let numbers: { el: HTMLElement; at: number }[] = []
  let span = { from: 0, to: 1 }

  const draw = (): void => {
    holder.replaceChildren()
    ink = null
    marks = []
    numbers = []
    if (!matchMedia('(min-width: 961px)').matches) return
    const box = path.getBoundingClientRect()
    const at = dots.map((dot) => {
      const r = dot.getBoundingClientRect()
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 }
    })
    const [a, b, c, dd, e, f] = at as [Point, Point, Point, Point, Point, Point]
    // From your last step the line curves round the end of its words, sweeps across to the lane between Claude's second
    // and third windows, wiggles down it and sweeps under the windows into Claude's first number - one line, never
    // cut, curves only, inside the part.
    const side = c.x < a.x ? -1 : 1
    const rect = (el: Element | null | undefined): DOMRect => el!.getBoundingClientRect()
    const words = [...stops[2]!.querySelectorAll('.path-label strong, .path-label p')].map((el) => rect(el))
    const textEdge = side < 0 ? Math.min(...words.map((w) => w.left)) - box.left : Math.max(...words.map((w) => w.right)) - box.left
    const textBottom = Math.max(...words.map((w) => w.bottom)) - box.top
    const win4 = rect(stops[3]!.querySelector('.path-picture'))
    const win5 = rect(stops[4]!.querySelector('.path-picture'))
    const win6 = rect(stops[5]!.querySelector('.path-picture'))
    const out = textEdge + side * 18
    // The lane between Claude's second and third windows (owner: not beside the first window).
    const lane = (side < 0 ? win5.right + win6.left : win5.left + win6.right) / 2 - box.left
    const mid = (textBottom + win4.top - box.top) / 2
    const under = win4.bottom - box.top + 14
    const side3 = (c.y + textBottom) / 2
    const laneTop = win4.top - box.top + 26
    const laneEnd = win4.bottom - box.top - 6
    const begin = { x: a.x - side * 46, y: a.y }
    const end = { x: f.x - side * 46, y: f.y }

    const wave = (p: Point, q: Point, up: number): string => {
      const m = (p.x + q.x) / 2
      return `C${(p.x + m) / 2} ${p.y + up} ${(m + q.x) / 2} ${q.y + up} ${q.x} ${q.y}`
    }
    const d = [
      `M${begin.x} ${begin.y} L${a.x} ${a.y}`,
      wave(a, b, -18),
      wave(b, c, -18),
      // Curves only, no straight runs (owner): round the words, across to the lane, a wiggle down it, under to 4.
      `C${c.x + side * 30} ${c.y} ${out} ${c.y + 18} ${out} ${side3}`,
      `C${out} ${mid + 14} ${lane} ${mid - 14} ${lane} ${laneTop}`,
      `C${lane + 7} ${laneTop + (laneEnd - laneTop) / 3} ${lane - 7} ${laneTop + ((laneEnd - laneTop) * 2) / 3} ${lane} ${laneEnd}`,
      `C${lane} ${under + 22} ${dd.x} ${under - 18} ${dd.x} ${dd.y}`,
      wave(dd, e, 18),
      wave(e, f, 18),
      `L${end.x} ${end.y}`,
    ].join(' ')

    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('width', String(box.width))
    svg.setAttribute('height', String(box.height))
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
    svg.innerHTML = `<defs><linearGradient id="road-ink" gradientUnits="userSpaceOnUse" x1="0" y1="${c.y}" x2="0" y2="${dd.y}"><stop offset="0" stop-color="#d97757"/><stop offset="1" stop-color="#19abab"/></linearGradient></defs>`
    for (const name of ['road-base', 'road-ink']) {
      const line = document.createElementNS(NS, 'path')
      line.setAttribute('d', d)
      line.setAttribute('class', `${name} is-one`)
      line.setAttribute('pathLength', '1')
      svg.append(line)
      if (name === 'road-ink') ink = line
    }
    // Where it starts: a filled dot before your first step.
    const dot = document.createElementNS(NS, 'circle')
    dot.setAttribute('cx', String(begin.x))
    dot.setAttribute('cy', String(begin.y))
    dot.setAttribute('r', '5')
    dot.setAttribute('class', 'road-start')
    svg.append(dot)
    // One arrowhead drawing everywhere: halfway along each stretch, and where the line ends.
    const pairs: [Point, Point, boolean][] = [[a, b, true], [b, c, true], [dd, e, false], [e, f, false]]
    const heads = [
      ...pairs.map(([p, q, you]) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 + (you ? -13.5 : 13.5), turn: q.x < p.x ? 180 : 0, you })),
      { x: lane, y: (laneTop + laneEnd) / 2, turn: 90, you: false },
      { x: end.x + 2 * -side, y: end.y, turn: -side < 0 ? 180 : 0, you: false },
    ]
    for (const head of heads) {
      const mark = document.createElementNS(NS, 'path')
      mark.setAttribute('d', 'M-6 -7 Q4 0 -6 7')
      mark.setAttribute('class', head.you ? 'road-head is-you' : 'road-head')
      mark.setAttribute('transform', `translate(${head.x} ${head.y}) rotate(${head.turn})`)
      svg.append(mark)
      marks.push({ el: mark, at: 0 })
    }
    // An arrow that walks the whole line, from the first step to the last.
    const walker = document.createElementNS(NS, 'path')
    walker.setAttribute('d', 'M-7 -8 L7 0 L-7 8 L-3 0 Z')
    walker.setAttribute('class', 'road-walker')
    walker.style.setProperty('offset-path', `path('${d}')`)
    svg.append(walker)
    holder.append(svg)

    // Where along the line each arrowhead and number sits, so each shows up as the line reaches it.
    const total = ink!.getTotalLength()
    const samples = Array.from({ length: 241 }, (_, i) => ink!.getPointAtLength((total * i) / 240))
    const near = (x: number, y: number): number => {
      let best = 0
      samples.forEach((pt, i) => {
        if (Math.hypot(pt.x - x, pt.y - y) < Math.hypot(samples[best]!.x - x, samples[best]!.y - y)) best = i
      })
      return best / 240
    }
    marks = marks.map(({ el }, i) => ({ el, at: near(heads[i]!.x, heads[i]!.y) }))
    numbers = dots.map((el, i) => ({ el, at: near(at[i]!.x, at[i]!.y) }))
    // The line is drawn while the part scrolls up: from when your first number is low on the screen to when Claude's
    // last number is a little above the middle.
    const top = box.top + scrollY
    span = { from: top + a.y - innerHeight * 0.85, to: top + f.y - innerHeight * 0.55 }
    follow()
  }

  const follow = (): void => {
    if (!ink) return
    const done = Math.min(1, Math.max(0, (scrollY - span.from) / Math.max(1, span.to - span.from)))
    ink.style.strokeDashoffset = String(1 - done)
    for (const { el, at } of marks) el.classList.toggle('is-reached', done >= at)
    for (const { el, at } of numbers) el.classList.toggle('is-reached', done >= at - 0.004)
    path.classList.toggle('is-drawn', done >= 1)
  }
  let tick = 0
  addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(tick)
      tick = requestAnimationFrame(follow)
    },
    { passive: true, signal },
  )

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
