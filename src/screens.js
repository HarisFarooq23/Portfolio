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
  code, yourMove,
  collabin: page('collabin', 'collabin.ai'),
  hammerhead: page('hammerhead', 'hammerheadpak.com'),
  chronicles: page('chronicles', 'gikichronicles.com', true),
  sultan: page('sultan', 'playmirsultan.vercel.app', true),
  github: page('github', 'github.com/HarisFarooq23')
}
