// Scroll-driven text. Headings are split into letters and body copy into words.
// How a heading arrives depends on where in the room it is:
//   place  letters are set down like chess pieces   (hostel front, wall, club sign)
//   lamp   letters catch one by one like the tube   (the room, the desk)
//   type   letters are typed with a block cursor    (everything on the big laptop)
//   rise   letters slide up out of the line         (the rest)
const MANNER = { yard: 'place', room: 'lamp', wall: 'place', sign: 'place', desk: 'lamp', night: 'place', screen: 'type' }
const c01 = v => Math.min(1, Math.max(0, v))
const out = t => 1 - Math.pow(1 - t, 3)

function splitHeading(h) {
  const text = h.textContent
  h.setAttribute('aria-label', text)
  h.textContent = ''
  const letters = []
  text.split(' ').forEach((word, i) => {
    if (i) h.append(' ')
    const w = document.createElement('span')
    w.className = 'hw'
    w.ariaHidden = 'true'
    for (const ch of word) {
      const s = document.createElement('span')
      s.className = 'ch'
      s.textContent = ch
      w.append(s)
      letters.push(s)
    }
    h.append(w)
  })
  return letters
}

function splitBody(copy, heading) {
  const units = []
  const walk = node => {
    for (const n of [...node.childNodes]) {
      if (n === heading) continue
      if (n.nodeType === 3) {
        if (!n.data.trim()) continue
        const f = document.createDocumentFragment()
        n.data.split(/(\s+)/).forEach(part => {
          if (!part) return
          if (!part.trim()) return f.append(' ')
          const s = document.createElement('span')
          s.className = 'w'
          s.textContent = part
          f.append(s)
          units.push(s)
        })
        n.replaceWith(f)
      } else if (n.nodeName === 'A') units.push(n) // links stay whole so their underline does too
      else walk(n)
    }
  }
  walk(copy)
  return units
}

export function splitCopy(section) {
  const copy = section.querySelector('.copy')
  if (!copy) return () => {}
  const heading = copy.querySelector('h1, h2')
  const manner = MANNER[section.dataset.shot] || 'rise'
  const letters = splitHeading(heading)
  const units = splitBody(copy, heading)
  heading.classList.add(manner)
  // the tube never lights evenly, so shuffle the order for 'lamp'
  const order = letters.map((_, i) => (manner === 'lamp' ? ((i * 7 + 3) % letters.length) : i))
  let last = ''

  return (enter, leave, calm) => {
    const key = `${enter.toFixed(3)}|${leave.toFixed(3)}`
    if (key === last) return
    last = key
    const off = enter <= 0 || leave >= 1
    copy.classList.toggle('off', off)
    if (off) return
    copy.style.opacity = calm ? Math.min(enter, 1 - leave) : 1 - leave
    copy.style.transform = calm || !leave ? '' : `translateY(${-leave * 9}vh)`
    if (calm) return

    const h = c01(enter / 0.62) * 2.4
    letters.forEach((el, i) => {
      const l = c01(h - 1.4 * (order[i] / Math.max(1, letters.length - 1)))
      const o = out(l)
      if (manner === 'type') {
        el.style.opacity = l > 0 ? 1 : 0
        el.classList.toggle('caret', l > 0 && l < 0.6)
      } else if (manner === 'place') {
        el.style.opacity = c01(l * 2)
        el.style.transform = l < 1 ? `translateY(${(o - 1) * 0.75}em) rotate(${(1 - o) * (i % 2 ? 16 : -16)}deg)` : ''
      } else if (manner === 'lamp') {
        el.style.opacity = 0.1 + 0.9 * o
        el.style.color = l < 1 ? `color-mix(in srgb, var(--paper) ${Math.round(o * 100)}%, var(--tube))` : ''
      } else el.style.transform = l < 1 ? `translateY(${(1 - o) * 118}%)` : ''
    })
    const b = c01((enter - 0.32) / 0.68) * 4
    units.forEach((el, i) => {
      const l = c01(b - 3 * (i / Math.max(1, units.length - 1)))
      el.style.opacity = l
      if (el.nodeName !== 'A') el.style.transform = l < 1 ? `translateY(${(1 - l) * 0.45}em)` : ''
    })
  }
}
