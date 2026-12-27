// Nav: plain words, no bar. The word for the section you are in turns heavy,
// and as you scroll on the weight passes to the next word.
const c01 = v => Math.min(1, Math.max(0, v))

export function buildNav(calm) {
  let travel = (top, now) => scrollTo({ top, behavior: now || calm.matches ? 'auto' : 'smooth' })
  const links = [...document.querySelectorAll('.nav a')]
  const live = () => document.documentElement.classList.contains('live')

  // where a section reads best: its text has just finished arriving
  const readAt = el => (el.id === 'start' ? 0 : el.offsetTop + (live() ? innerHeight * 0.14 : 0))
  const go = el => travel(readAt(el))
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]')
    const el = a && document.querySelector(a.getAttribute('href'))
    if (!el || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    history.replaceState(null, '', a.getAttribute('href'))
    go(el)
  })
  // pinned text can take keyboard focus from anywhere, so bring its section into view
  document.addEventListener('focusin', e => {
    const s = e.target.closest?.('main section')
    if (s && live() && s.querySelector('.copy').classList.contains('off')) travel(readAt(s), true)
  })
  if (location.hash) addEventListener('load', () => {
    const el = document.getElementById(location.hash.slice(1))
    if (el) scrollTo(0, readAt(el))
  })

  let stops = []
  const measure = () => (stops = links.map(a => readAt(document.querySelector(a.getAttribute('href')))))
  new ResizeObserver(measure).observe(document.body)

  let current = -1
  const drawn = []
  return {
    update(y) {
      if (!stops.length) return
      let i = 0
      while (i < stops.length - 1 && y >= stops[i + 1] - 2) i++
      // hand over during the last screen before the next stop
      const reach = innerHeight * 0.9
      const t = i < stops.length - 1 ? c01((y - stops[i + 1] + reach) / reach) : 0
      const pass = calm.matches ? 0 : t * t * (3 - 2 * t)
      links.forEach((a, n) => {
        const s = Math.round((n === i ? 1 - pass : n === i + 1 ? pass : 0) * 100) / 100
        if (drawn[n] === s) return
        drawn[n] = s
        a.style.fontWeight = Math.round(480 + 420 * s)
        a.style.letterSpacing = `${-0.015 - 0.035 * s}em`
      })
      if (i !== current) {
        current = i
        links.forEach((l, n) => (n === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')))
      }
    },
    go: hash => go(document.querySelector(hash)),
    to: y => travel(y),
    setTravel: fn => (travel = fn)
  }
}
