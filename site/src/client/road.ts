import { all } from './dom.ts'

/**
 * "How it works" in two rows of three: one road joins the six numbers - along the top row, round a soft corner, back
 * along the bottom row - and every link between two numbers carries the same arrow, turned to where the road goes.
 * The road is measured from where the numbers really are, so it follows the layout on any wide screen; it is drawn
 * again when the window is resized. On narrow screens (one column) there is no road. Drawn into li.path-wave.
 */
const NS = 'http://www.w3.org/2000/svg'

export function initRoad(signal: AbortSignal): void {
  const path = document.querySelector<HTMLElement>('#example .path')
  const holder = path?.querySelector<HTMLElement>('.path-wave')
  if (!path || !holder) return
  const dots = all<HTMLElement>('.path-dot', path)
  if (dots.length !== 6) return

  const draw = (): void => {
    holder.replaceChildren()
    if (!matchMedia('(min-width: 961px)').matches) return
    const box = path.getBoundingClientRect()
    const at = dots.map((dot) => {
      const r = dot.getBoundingClientRect()
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, r: r.width / 2 }
    })
    const [a, b, c, d, e, f] = at as [typeof at[0], typeof at[0], typeof at[0], typeof at[0], typeof at[0], typeof at[0]]
    // The turn runs down the outside margin of the part (the road's own room beside the windows), on the side the
    // rows end on, so it never crosses a window or its words.
    const out = c.x < b.x ? -1 : 1
    const room = parseFloat(getComputedStyle(path).paddingInlineStart) || 72
    const edge = out < 0 ? room / 2 : box.width - room / 2
    const bend = 22
    const road = [
      `M${a.x} ${a.y}`,
      `L${c.x} ${c.y}`,
      `L${edge - out * bend} ${c.y}`,
      `Q${edge} ${c.y} ${edge} ${c.y + bend}`,
      `L${edge} ${d.y - bend}`,
      `Q${edge} ${d.y} ${edge - out * bend} ${d.y}`,
      `L${f.x} ${f.y}`,
    ].join(' ')

    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('width', String(box.width))
    svg.setAttribute('height', String(box.height))
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
    svg.innerHTML = `<defs><linearGradient id="road-ink" gradientUnits="userSpaceOnUse" x1="${a.x}" y1="${a.y}" x2="${f.x}" y2="${f.y}"><stop offset="0" stop-color="#d97757"/><stop offset="0.5" stop-color="#d97757"/><stop offset="0.62" stop-color="#19abab"/><stop offset="1" stop-color="#19abab"/></linearGradient></defs>`
    for (const name of ['road-base', 'road-ink', 'road-light']) {
      const line = document.createElementNS(NS, 'path')
      line.setAttribute('d', road)
      line.setAttribute('class', name)
      line.setAttribute('pathLength', '1')
      svg.append(line)
    }
    // One arrow drawing for every link, set halfway between two numbers and turned toward the next one.
    const links: [typeof a, typeof a][] = [[a, b], [b, c], [d, e], [e, f]]
    const heads = links.map(([from, to]) => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, turn: to.x < from.x ? 180 : 0, you: from === a || from === b }))
    heads.push({ x: edge, y: (c.y + d.y) / 2, turn: 90, you: true })
    for (const head of heads) {
      const mark = document.createElementNS(NS, 'path')
      mark.setAttribute('d', 'M-7 -8 L5 0 L-7 8')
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
