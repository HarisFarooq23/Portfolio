// His five favourites on the shelf over the desk.
// The motion is the "3D Book Carousel Reading Mode" component (cue074) moved from CSS 3D into
// this scene: a spine turns into a cover as it reaches the middle, and an opened book rises,
// then swings its cover back. The numbers below are the component's, in its own pixels.
import * as THREE from 'three'
import * as art from './art.js'
import { kit, paint, c01 } from './kit.js'

const PX = 0.0057 // one component pixel in room units
const OPEN_W = 240
const GAP = 80
const smoothstep = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const SANS = '"Inter Variable", sans-serif'

export const BOOKS = [
  { title: "Socrates' Defence", by: 'Plato', about: 'Socrates on trial for his life, speaking for himself.', color: '#1c1b1a', ink: '#f2e6cf', accent: '#d9482b', spineW: 34, h: 316, draw: cup },
  { title: 'Poetics', by: 'Aristotle', about: 'What makes a tragedy work: plot first, then character.', color: '#1f7f83', ink: '#eaf4ee', accent: '#0f5559', spineW: 30, h: 330, draw: masks },
  { title: 'The Essential Rumi', by: 'Translated by Coleman Barks', about: 'Poems of love, longing and the turn towards God.', color: '#c2202b', ink: '#fff0dc', accent: '#7d0d16', spineW: 62, h: 362, draw: whirl },
  { title: 'Metaphysics', by: 'Aristotle', about: 'What it means for anything to be, and why.', color: '#7b7e80', ink: '#ffffff', accent: '#3d4144', spineW: 56, h: 350, rotZ: -2.5, draw: spheres },
  { title: 'Symposium', by: 'Plato', about: 'A drinking party where each guest makes a speech on love.', color: '#e2a92e', ink: '#1d160c', accent: '#8b2f1c', spineW: 32, h: 324, draw: table }
]

function cup(x, b) {
  x.fillStyle = b.accent
  x.beginPath()
  x.moveTo(110, 420)
  x.quadraticCurveTo(240, 640, 370, 420)
  x.fill()
  x.fillRect(228, 520, 24, 110)
  x.fillRect(170, 622, 140, 20)
  x.fillStyle = b.ink
  x.beginPath()
  x.ellipse(240, 420, 130, 26, 0, 0, 7)
  x.fill()
  x.fillStyle = '#5d8a4a'
  x.beginPath()
  x.ellipse(240, 424, 108, 17, 0, 0, 7)
  x.fill()
}
function masks(x, b) {
  x.strokeStyle = b.accent
  x.lineWidth = 7
  for (let y = 330; y < 700; y += 26) {
    x.beginPath()
    for (let a = 30; a <= 450; a += 10) x.lineTo(a, y + Math.sin(a / 31 + y) * 5)
    x.stroke()
  }
  ;[[165, 470, 1], [318, 540, -1]].forEach(([a, c, s]) => {
    x.fillStyle = b.ink
    x.beginPath()
    x.ellipse(a, c, 82, 104, s * 0.12, 0, 7)
    x.fill()
    x.strokeStyle = b.accent
    x.lineWidth = 13
    x.lineCap = 'round'
    ;[-32, 32].forEach(d => {
      x.beginPath()
      x.arc(a + d, c - 16, 15, s > 0 ? Math.PI : 0, s > 0 ? 0 : Math.PI)
      x.stroke()
    })
    x.beginPath()
    if (s > 0) x.arc(a, c + 26, 34, 0.2, Math.PI - 0.2)
    else x.arc(a, c + 66, 34, Math.PI + 0.2, -0.2)
    x.stroke()
  })
}
function whirl(x, b) {
  x.lineCap = 'round'
  for (let i = 0; i < 30; i++) {
    x.strokeStyle = i % 3 ? b.ink : b.accent
    x.lineWidth = 3 + (i % 3) * 2
    x.beginPath()
    x.ellipse(240, 500, 24 + i * 5.6, 10 + i * 5.4, i * 0.21, 0.4, 5.2)
    x.stroke()
  }
}
function spheres(x, b) {
  x.strokeStyle = b.ink
  for (let i = 0; i < 8; i++) {
    x.lineWidth = i === 0 ? 0 : 4
    x.beginPath()
    x.arc(240, 510, 18 + i * 22, 0, 7)
    if (i) x.stroke()
    x.fillStyle = i ? b.accent : b.ink
    x.beginPath()
    x.arc(240 + Math.cos(i * 2.1) * (18 + i * 22) * (i ? 1 : 0), 510 + Math.sin(i * 2.1) * (18 + i * 22) * (i ? 1 : 0), i ? 11 : 18, 0, 7)
    x.fill()
  }
}
function table(x, b) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 - 1.57
    x.save()
    x.translate(240 + Math.cos(a) * 138, 510 + Math.sin(a) * 138)
    x.rotate(a + 1.57)
    x.fillStyle = i ? b.accent : b.ink
    x.beginPath()
    x.arc(0, 0, 36, Math.PI, 0)
    x.fill()
    x.beginPath()
    x.arc(0, -48, 18, 0, 7)
    x.fill()
    x.restore()
  }
  x.beginPath()
  x.arc(240, 510, 58, 0, 7)
  x.fill()
}

function wrap(x, text, left, top, width, line) {
  let row = ''
  for (const w of text.split(' ')) {
    if (row && x.measureText(`${row} ${w}`).width > width) {
      x.fillText(row, left, top)
      top += line
      row = w
    } else row = row ? `${row} ${w}` : w
  }
  x.fillText(row, left, top)
  return top + line
}

function cover(b) {
  const [c, x] = art.canvas(480, b.h * 2)
  x.fillStyle = b.color
  x.fillRect(0, 0, 480, b.h * 2)
  x.save()
  x.translate(0, b.h * 2 - 720)
  b.draw(x, b)
  x.restore()
  x.fillStyle = b.ink
  x.letterSpacing = '-3px'
  let size = 74
  do x.font = `900 ${size}px ${SANS}`
  while (Math.max(...b.title.split(' ').map(w => x.measureText(w.toUpperCase()).width)) > 412 && --size)
  const y = wrap(x, b.title.toUpperCase(), 34, 40 + size * 0.8, 420, size * 0.92)
  x.letterSpacing = '0px'
  x.font = `600 25px ${SANS}`
  x.fillText(b.by, 36, y - size * 0.92 + 48)
  // the component's light across the cover, bright at the hinge
  const g = x.createLinearGradient(0, 0, 480, 0)
  g.addColorStop(0, 'rgba(255,255,255,.2)')
  g.addColorStop(0.1, 'rgba(255,255,255,0)')
  g.addColorStop(0.95, 'rgba(0,0,0,.1)')
  g.addColorStop(1, 'rgba(0,0,0,.2)')
  x.fillStyle = g
  x.fillRect(0, 0, 480, b.h * 2)
  return art.weathered(c, 0.5)
}
function spine(b) {
  const [c, x] = art.canvas(b.h * 3, b.spineW * 3)
  const [w, h] = [c.width, c.height]
  x.fillStyle = b.color
  x.fillRect(0, 0, w, h)
  const g = x.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, 'rgba(0,0,0,.35)')
  g.addColorStop(0.3, 'rgba(255,255,255,.14)')
  g.addColorStop(1, 'rgba(0,0,0,.25)')
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
  x.fillStyle = b.ink
  x.textBaseline = 'middle'
  x.textAlign = 'center'
  let size = Math.min(76, h * 0.62)
  do x.font = `900 ${size}px ${SANS}`
  while (x.measureText(b.title.toUpperCase()).width > w * 0.86 && --size)
  x.fillText(b.title.toUpperCase(), w / 2, h * 0.53)
  return c
}
function firstPage(b) {
  const [c, x] = art.canvas(472, b.h * 2)
  x.fillStyle = '#fbf7ec'
  x.fillRect(0, 0, 472, b.h * 2)
  const g = x.createLinearGradient(0, 0, 80, 0)
  g.addColorStop(0, 'rgba(60,40,10,.28)')
  g.addColorStop(1, 'rgba(60,40,10,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 80, b.h * 2)
  x.fillStyle = '#17120c'
  x.letterSpacing = '-2px'
  let size = 58
  do x.font = `900 ${size}px ${SANS}`
  while (Math.max(...b.title.split(' ').map(w => x.measureText(w.toUpperCase()).width)) > 370 && --size)
  let y = wrap(x, b.title.toUpperCase(), 56, 190, 380, size * 0.95)
  x.letterSpacing = '0px'
  x.font = `800 27px ${SANS}`
  x.fillText(b.by, 57, y, 390)
  x.fillRect(57, y + 34, 40, 4)
  x.font = `650 34px ${SANS}`
  wrap(x, b.about, 57, y + 100, 380, 46)
  return c
}

export function buildBooks(scene, x0, floor, front) {
  const { add, flat, group } = kit(scene)
  const track = group(x0, floor, front)
  const leaf = paint('#e6dcc4', { kind: 'paper', roughness: 0.95 })
  const map = c => paint('#ffffff', { map: art.texture(c), kind: 'paper', roughness: 0.6 })
  const W = OPEN_W * PX
  const list = BOOKS.map(b => {
    const s = b.spineW * PX
    const h = b.h * PX
    const wrapper = group(0, 0, 0, track)
    const book = group(0, 0, 0, wrapper)
    const cloth = paint(b.color, { kind: 'weave', thin: 0, bump: 0.5, rim: 0.2, vary: 0.15, roughness: 0.6 })
    const plane = (w, mat, x, z, ry, parent = book) => {
      const m = add(new THREE.PlaneGeometry(w, h), mat, x, h / 2, z, parent)
      m.rotation.y = ry
      return m
    }
    // pages, back board and spine
    add(new THREE.BoxGeometry(W - 0.05, h - 0.06, s - 0.03), leaf, W / 2, h / 2, -0.006, book)
    add(new THREE.BoxGeometry(W, h, 0.02), cloth, W / 2, h / 2, -s / 2, book)
    add(new THREE.BoxGeometry(0.02, h, s), cloth, 0, h / 2, 0, book)
    const spineMat = map(spine(b))
    const text = plane(1, spineMat, -0.0115, 0, -Math.PI / 2)
    text.geometry = new THREE.PlaneGeometry(h, s).rotateZ(-Math.PI / 2)
    flat(plane(W - 0.04, map(firstPage(b)), W / 2, s / 2 - 0.018, 0))
    const hinge = group(0, 0, s / 2, book)
    add(new THREE.BoxGeometry(W, h, 0.018), cloth, W / 2, h / 2, 0, hinge)
    flat(plane(W, map(cover(b)), W / 2, 0.0105, 0, hinge))
    flat(plane(W - 0.02, paint('#e6dcc4', { kind: 'paper' }), W / 2, -0.0105, Math.PI, hinge))
    return { b, wrapper, book, hinge, spineMat, open: 0 }
  })

  let opened = -1
  let current = 0
  const width = (i, cur) => {
    const eo = smoothstep(Math.max(0, 1 - Math.abs(i - cur)))
    return BOOKS[i].spineW + eo * (OPEN_W - BOOKS[i].spineW)
  }
  let last = ''
  return {
    group: track,
    list,
    // which book faces you
    active: () => Math.round(current),
    isOpen: i => opened === i,
    toggle: i => (opened = opened === i ? -1 : i),
    // progress: 0 to 1 through the shelf section. Returns true when anything moved.
    update(progress, dt) {
      // pause on each cover, turn quickly between them
      const raw = c01(progress) * BOOKS.length - 0.5
      const n = Math.min(BOOKS.length - 1, Math.max(0, Math.round(raw)))
      const d = Math.min(0.5, Math.max(-0.5, raw - n))
      current = Math.min(BOOKS.length - 1, Math.max(0, n + Math.sign(d) * 0.5 * Math.pow(Math.abs(d) * 2, 3)))
      if (opened >= 0 && (progress <= 0 || progress >= 1 || Math.abs(opened - current) > 0.3)) opened = -1
      const pos = []
      let left = 0
      BOOKS.forEach((_, i) => {
        pos[i] = left
        left += width(i, current) + GAP
      })
      const middle = i => pos[i] + width(i, current) / 2
      const prev = Math.floor(current)
      const camera = middle(prev) + (middle(Math.min(prev + 1, BOOKS.length - 1)) - middle(prev)) * (current - prev)
      list.forEach((o, i) => {
        const eo = smoothstep(Math.max(0, 1 - Math.abs(i - current)))
        const goal = opened === i ? 1 : 0
        o.open += (goal - o.open) * (1 - Math.exp(-dt * 3.8))
        if (Math.abs(goal - o.open) < 0.001) o.open = goal
        const rise = smoothstep(Math.min(1, o.open * 2))
        const swing = smoothstep(Math.max(0, (o.open - 0.5) * 2))
        o.wrapper.position.set(
          (pos[i] - camera + (1 - eo) * (o.b.spineW / 2) + swing * (OPEN_W / 2)) * PX,
          rise * 60 * PX,
          (eo * 60 + rise * 150) * PX
        )
        o.wrapper.scale.setScalar(1 + eo * 0.05)
        o.wrapper.rotation.z = -((o.b.rotZ || 0) * (1 - eo) * Math.PI) / 180
        o.book.rotation.y = ((1 - eo) * Math.PI) / 2
        o.hinge.rotation.y = (swing * -140 * Math.PI) / 180
        o.spineMat.color.setScalar(0.75 + eo * 0.25)
      })
      const key = current.toFixed(3) + list.map(o => o.open.toFixed(3))
      const moved = key !== last
      last = key
      return moved
    }
  }
}
