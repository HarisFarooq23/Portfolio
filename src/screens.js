// What the big laptop displays. Every program is draw(ctx, W, H, p, t):
// p = 0..1 scroll progress through its section, t = seconds.
import { drawPiece, rng } from './art.js'

export const W = 1200
export const H = 750
const UI = '"Inter Variable", sans-serif'
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = t => t * t * (3 - 2 * t)

function bar(x, title, bg = '#17191f', fg = '#aab0bd') {
  x.fillStyle = bg
  x.fillRect(0, 0, W, 46)
  x.fillStyle = fg
  x.font = `500 23px ${UI}`
  x.textAlign = 'left'
  x.fillText(title, 24, 31)
  x.lineWidth = 2.5
  x.strokeStyle = fg
  x.strokeRect(W - 86, 16, 14, 14)
  x.beginPath()
  x.moveTo(W - 42, 16)
  x.lineTo(W - 28, 30)
  x.moveTo(W - 28, 16)
  x.lineTo(W - 42, 30)
  x.stroke()
}

// ---------- the real pages, photographed from the live sites ----------
const files = import.meta.glob('./pages/*.webp', { eager: true, import: 'default' })
const shots = {}
export const loadPages = () => Promise.all(Object.entries(files).map(async ([path, url]) => {
  const img = new Image()
  img.src = url
  await img.decode().catch(() => {})
  shots[path.match(/([\w-]+)\.webp/)[1]] = img
}))
// scrolling the portfolio scrolls the page, or fades it on where the site itself stays put
const page = (name, url, fade) => (x, w, h, p) => {
  const [a, b] = [shots[`${name}-1`], shots[`${name}-2`]]
  x.fillStyle = '#111'
  x.fillRect(0, 0, w, h)
  const e = ease(clamp((p - 0.35) / 0.4))
  if (a?.width) x.drawImage(a, 0, 46 - (fade ? 0 : e * h), w, h)
  if (b?.width && e) {
    x.globalAlpha = fade ? e : 1
    x.drawImage(b, 0, 46 + (fade ? 0 : (1 - e) * h), w, h)
    x.globalAlpha = 1
  }
  bar(x, url)
}

// ---------- the shuttle system: its own stops, weights and wording (finalcode.cpp) ----------
const STOPS = [['auditorium', 100, 170], ['Academic block', 260, 300], ['Sports Complex', 90, 650], ['Admin Block', 430, 420], ['Faculty Club', 720, 190], ['medical centre', 610, 560], ['faculty residential area', 560, 690], ['Boys Hostel 1', 230, 545], ['New Girls Hostel', 690, 370]]
const ROADS = [[1, 2, 1], [2, 4, 2], [4, 8, 2], [8, 3, 1], [4, 9, 3], [9, 5, 2], [4, 6, 3], [6, 7, 3], [9, 6, 1]]
const ROUTE = [1, 2, 4, 6, 7]
function transit(x, w, h, p) {
  x.fillStyle = '#10151a'
  x.fillRect(0, 0, w, h)
  const at = n => [STOPS[n - 1][1] * 0.86 - 20, STOPS[n - 1][2]]
  const go = clamp((p - 0.12) / 0.55) * (ROUTE.length - 1)
  const line = (a, b, f, col, lw) => {
    const [p0, p1] = [at(a), at(b)]
    x.strokeStyle = col
    x.lineWidth = lw
    x.lineCap = 'round'
    x.beginPath()
    x.moveTo(...p0)
    x.lineTo(p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f)
    x.stroke()
  }
  ROADS.forEach(([a, b]) => line(a, b, 1, '#33404b', 10))
  ROUTE.slice(1).forEach((n, i) => go > i && line(ROUTE[i], n, clamp(go - i), '#ffbe35', 12))
  x.textAlign = 'center'
  ROADS.forEach(([a, b, d]) => {
    const [p0, p1] = [at(a), at(b)]
    x.fillStyle = '#10151a'
    x.beginPath()
    x.arc((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 19, 0, 7)
    x.fill()
    x.fillStyle = '#9fb0bd'
    x.font = `700 24px ${UI}`
    x.fillText(d, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 9)
  })
  STOPS.forEach(([name], i) => {
    const [a, b] = at(i + 1)
    const on = ROUTE.indexOf(i + 1) >= 0 && go >= ROUTE.indexOf(i + 1) && p > 0.1
    x.fillStyle = on ? '#ffbe35' : '#dfe7ec'
    x.beginPath()
    x.arc(a, b, 15, 0, 7)
    x.fill()
    x.textAlign = 'left'
    x.font = `600 23px ${UI}`
    x.fillText(name, a + 26, b - 12)
  })
  const n = Math.min(ROUTE.length - 1, Math.floor(go))
  const [a, b] = at(ROUTE[n])
  const [c, d] = at(ROUTE[Math.min(ROUTE.length - 1, n + 1)])
  x.fillStyle = '#ffffff'
  x.beginPath()
  x.roundRect(a + (c - a) * (go - n) - 24, b + (d - b) * (go - n) - 16, 48, 32, 8)
  x.fill()
  x.fillStyle = '#0a0d10'
  x.fillRect(850, 46, 350, h)
  x.font = '21px Consolas, "Courier New", monospace'
  const say = ['=== REQUEST SHUTTLE ===', '', 'Pickup Stop ID: 1', 'Drop Stop ID: 7', '', ...ROUTE.slice(1).map((s, i) => (go > i ? `${ROUTE[i]} -> ${s}` : '')), '', ...(go >= ROUTE.length - 1 ? ['Route found!', 'Distance: 9 units', 'Estimated: 45 minutes'] : [])]
  say.forEach((s, i) => {
    x.fillStyle = i > 9 ? '#ffbe35' : '#c8d4dc'
    x.fillText(s, 876, 110 + i * 38)
  })
  bar(x, 'finalcode.cpp', '#0a0d10')
}

function code(x, w, h, p, t) {
  const cols = ['#c792ea', '#82aaff', '#c3e88d', '#f78c6c', '#7f8aa3', '#ffcb6b']
  x.fillStyle = '#14161c'
  x.fillRect(0, 0, w, h)
  const r = rng(42)
  const typed = Math.floor(t * 9) % 420
  let n = 0
  for (let l = 0; l < 22; l++) {
    x.fillStyle = '#3a4050'
    x.fillRect(28, 82 + l * 30, 16, 9)
    let px = 70 + ((r() * 4) | 0) * 26
    const words = 2 + ((r() * 5) | 0)
    for (let i = 0; i < words; i++) {
      const ww = 24 + r() * 90
      n += 4
      x.fillStyle = cols[(r() * 6) | 0]
      if (px + ww < 640 && (l < 16 || n < 280 + typed)) x.fillRect(px, 80 + l * 30, ww, 12)
      px += ww + 12
    }
  }
  x.fillStyle = '#1d2028'
  x.fillRect(690, 46, 510, h)
  ;[[96, 120], [270, 190], [520, 150]].forEach(([y, hh], i) => {
    x.fillStyle = '#2b2f3b'
    x.beginPath()
    x.roundRect(724, y, 440, hh, 14)
    x.fill()
    const rr = rng(i + 3)
    for (let k = 0; k < hh / 34 - 1; k++) {
      x.fillStyle = k ? '#717a90' : '#a78bfa'
      x.fillRect(750, y + 28 + k * 32, 120 + rr() * 260, 11)
    }
  })
  bar(x, 'main.py')
}

const START = `rnbqkbnrpppppppp${'.'.repeat(32)}PPPPPPPPRNBQKBNR`
function yourMove(x, w, h) {
  x.fillStyle = '#1b130c'
  x.fillRect(0, 0, w, h)
  const S = 80
  ;[...START].forEach((ch, q) => {
    const c = q % 8
    const r = (q / 8) | 0
    x.fillStyle = (c + r) % 2 ? '#7d5130' : '#e6cfa5'
    x.fillRect(40 + c * S, 78 + r * S, S, S)
    if (ch === '.') return
    const white = ch === ch.toUpperCase()
    drawPiece(x, ch.toLowerCase(), 40 + (c + 0.5) * S, 78 + (r + 0.9) * S, S * 0.74, white ? '#fffaf0' : '#1d1510', white ? '#2b1a0d' : '#d9bd90', 0.03)
  })
  x.fillStyle = '#ffbe35'
  x.textAlign = 'left'
  x.letterSpacing = '-5px'
  x.font = `900 108px ${UI}`
  x.fillText('YOUR', 736, 380)
  x.fillText('MOVE.', 736, 476)
  x.letterSpacing = '0px'
  bar(x, 'playMirSultan', '#120c07', '#b99a6b')
}

export const MAIN = {
  code, transit, yourMove,
  collabin: page('collabin', 'collabin.ai'),
  hammerhead: page('hammerhead', 'hammerheadpak.com'),
  chronicles: page('chronicles', 'gikichronicles.com', true),
  sultan: page('sultan', 'playmirsultan.vercel.app', true),
  github: page('github', 'github.com/HarisFarooq23')
}
