// What the two laptops display. Every program is draw(ctx, W, H, p, t):
// p = 0..1 scroll progress through its section, t = seconds.
import { drawPiece, rng } from './art.js'
import game from './capablanca.json'

export const W = 1200
export const H = 750
const UI = '"Archivo Variable", sans-serif'
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t

function bar(x, title, bg = '#17191f', fg = '#aab0bd') {
  x.fillStyle = bg
  x.fillRect(0, 0, W, 54)
  x.fillStyle = fg
  x.font = `500 26px ${UI}`
  x.textAlign = 'left'
  x.fillText(title, 26, 36)
  x.lineWidth = 2.5
  x.strokeStyle = fg
  x.strokeRect(W - 92, 19, 16, 16)
  x.beginPath()
  x.moveTo(W - 44, 19)
  x.lineTo(W - 28, 35)
  x.moveTo(W - 28, 19)
  x.lineTo(W - 44, 35)
  x.stroke()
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
  x.fillRect(690, 54, 510, h)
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

// only the last few moves of the game are played out
const FINISH = 6
const chess = (x, w, h, p) => board(x, w, h, game.length - 1 - FINISH + clamp(p * 1.2) * FINISH)
function board(x, w, h, raw) {
  x.fillStyle = '#1b130c'
  x.fillRect(0, 0, w, h)
  const S = 80
  const ox = 40
  const oy = 78
  const i = Math.min(game.length - 1, Math.floor(raw))
  const next = game[i + 1]
  const f = next ? clamp((raw - i) * 1.6) : 0
  for (let q = 0; q < 64; q++) {
    const c = q % 8
    const r = (q / 8) | 0
    x.fillStyle = (c + r) % 2 ? '#7d5130' : '#e6cfa5'
    x.fillRect(ox + c * S, oy + r * S, S, S)
  }
  const last = game[i]
  if (last.n) {
    x.fillStyle = 'rgba(250,190,40,.45)'
    ;[last.f, last.t].forEach(q => x.fillRect(ox + (q % 8) * S, oy + ((q / 8) | 0) * S, S, S))
  }
  const put = (ch, c, r) => {
    const white = ch === ch.toUpperCase()
    drawPiece(x, ch.toLowerCase(), ox + (c + 0.5) * S, oy + (r + 0.9) * S, S * 0.74, white ? '#fffaf0' : '#1d1510', white ? '#2b1a0d' : '#d9bd90', 0.03)
  }
  let moving
  ;[...last.b].forEach((ch, q) => {
    if (ch === '.') return
    if (next && q === next.f) return void (moving = ch)
    put(ch, q % 8, (q / 8) | 0)
  })
  if (moving) put(moving, mix(next.f % 8, next.t % 8, f), mix((next.f / 8) | 0, (next.t / 8) | 0, f))
  x.textAlign = 'left'
  x.fillStyle = '#f2dfba'
  x.font = `800 54px ${UI}`
  x.fillText('Sultan Khan', 732, 142)
  x.fillStyle = '#b99a6b'
  x.font = `400 27px ${UI}`
  x.fillText('against Capablanca', 732, 184)
  x.fillText('Hastings, 1930', 732, 222)
  const from = Math.max(1, i - 11)
  for (let k = from; k <= i; k++) {
    const a = k - from
    x.fillStyle = k === i ? '#ffbe35' : '#d8c3a0'
    x.font = `${k === i ? 700 : 400} 27px ${UI}`
    const num = k % 2 ? `${(k + 1) / 2}. ` : `${k / 2}... `
    x.fillText(num + game[k].n, 732 + (a % 2) * 200, 300 + ((a / 2) | 0) * 50)
  }
  if (i === game.length - 1) {
    x.fillStyle = '#ffbe35'
    x.font = `800 52px ${UI}`
    x.fillText('White wins', 732, 676)
  }
  bar(x, 'playMirSultan', '#120c07', '#b99a6b')
}

function bill(x, w, h, p) {
  x.fillStyle = '#e9ece6'
  x.fillRect(0, 0, w, h)
  x.fillStyle = '#fff'
  x.fillRect(70, 84, 520, 640)
  x.fillStyle = '#174f8a'
  x.fillRect(70, 84, 520, 76)
  x.fillStyle = '#fff'
  x.textAlign = 'left'
  x.font = `700 32px ${UI}`
  x.fillText('Electricity bill (sample)', 96, 133)
  const rows = ['Units used', 'Billing days', 'Slab rate', 'Late surcharge', 'Delivery date', 'Removed fees', 'Total']
  const bad = [0, 1, 0, 1, 0, 1, 0]
  const y0 = 212
  const scan = clamp(p * 1.7) * 560 + 170
  rows.forEach((n, i) => {
    const y = y0 + i * 70
    const hit = scan > y
    if (hit && bad[i]) {
      x.fillStyle = '#ffe0d8'
      x.fillRect(84, y - 36, 492, 58)
    }
    x.fillStyle = '#2b3430'
    x.font = `400 26px ${UI}`
    x.fillText(n, 100, y)
    x.fillStyle = hit && bad[i] ? '#c23a20' : '#b9c0bb'
    x.fillRect(420, y - 17, 130, 14)
    if (hit) {
      x.strokeStyle = bad[i] ? '#c23a20' : '#12795a'
      x.lineWidth = 6
      x.beginPath()
      if (bad[i]) {
        x.moveTo(610, y - 24)
        x.lineTo(632, y - 2)
        x.moveTo(632, y - 24)
        x.lineTo(610, y - 2)
      } else {
        x.moveTo(608, y - 12)
        x.lineTo(618, y - 1)
        x.lineTo(638, y - 25)
      }
      x.stroke()
    }
  })
  if (scan < 725) {
    x.fillStyle = 'rgba(18,121,90,.18)'
    x.fillRect(70, scan - 46, 520, 46)
    x.fillStyle = '#12795a'
    x.fillRect(58, scan, 544, 5)
  }
  const c = clamp((p - 0.6) / 0.25)
  x.globalAlpha = c
  x.fillStyle = '#12795a'
  x.beginPath()
  x.roundRect(690, 110 + (1 - c) * 50, 450, 540, 18)
  x.fill()
  x.fillStyle = '#fff'
  x.font = `800 44px ${UI}`
  x.fillText('Complaint ready', 726, 190 + (1 - c) * 50)
  for (let i = 0; i < 9; i++) {
    x.globalAlpha = c * (p > 0.66 + i * 0.025 ? 0.85 : 0.15)
    x.fillRect(726, 236 + i * 38, i % 4 === 3 ? 210 : 372, 13)
  }
  x.globalAlpha = 1
  bar(x, 'Pasbaan', '#0d3b2d', '#cfe8dd')
}

const STOPS = ['Karachi', 'Hyderabad', 'Sukkur', 'Multan', 'Lahore', 'Rawalpindi', 'Islamabad']
function train(x, w, h, p, t) {
  const P = 10
  const px = (c, a, b, ww, hh) => {
    x.fillStyle = c
    x.fillRect(Math.round(a) * P, Math.round(b) * P, Math.round(ww) * P, Math.round(hh) * P)
  }
  const sky = ['#2b2350', '#5a3468', '#a2496d', '#e2755b', '#f6b26b']
  sky.forEach((c, i) => px(c, 0, 5 + i * 9, 120, 10))
  px('#ffe9a8', 88, 24, 10, 10)
  px('#ffe9a8', 87, 26, 12, 6)
  const d = p * 260 + t * 2
  const hill = (c, y, amp, sp) => {
    for (let i = 0; i < 120; i++) {
      const u = i + Math.floor(d * sp)
      const hh = Math.round((Math.sin(u * 0.07) + Math.sin(u * 0.17) * 0.5) * amp)
      px(c, i, y - hh, 1, 75 - y + hh)
    }
  }
  hill('#6d3e6e', 40, 5, 0.15)
  hill('#4a2f5e', 48, 3, 0.4)
  px('#3d5a3a', 0, 55, 120, 20)
  for (let i = 0; i < 8; i++) {
    const u = (((i * 23 - d * 0.9) % 184) + 184) % 184 - 20
    px('#5b3b22', u + 2, 46, 2, 10)
    px('#2f4f33', u - 1, 40, 8, 4)
    px('#3e6a40', u, 38, 6, 3)
    if (i % 3 === 0) {
      px('#e8d7b0', u + 10, 45, 8, 11)
      px('#e8d7b0', u + 12, 42, 4, 3)
      px('#0f6b50', u + 13, 40, 2, 2)
    }
  }
  px('#4a3b30', 0, 65, 120, 3)
  for (let i = 0; i < 16; i++) px('#2c211a', (((i * 8 - d * 2) % 128) + 128) % 128 - 4, 66, 4, 2)
  px('#b8b2a4', 0, 64, 120, 1)
  const b = Math.floor(t * 6) % 2
  for (let c = 0; c < 3; c++) {
    const a = 4 + c * 29
    px('#0f6b50', a, 49 + (c === b ? 0 : 0), 27, 12)
    px('#f0d9a0', a, 52, 27, 1)
    px('#0a4735', a, 48, 27, 1)
    for (let k = 0; k < 4; k++) px('#ffd97a', a + 3 + k * 6, 54, 4, 4)
    px('#1b1713', a + 27, 58, 2, 1)
    px('#1b1713', a + 3, 61, 4, 3)
    px('#1b1713', a + 20, 61, 4, 3)
  }
  px('#a8341f', 91, 47, 22, 14)
  px('#f0d9a0', 91, 56, 24, 2)
  px('#ffd97a', 104, 49, 6, 4)
  px('#a8341f', 113, 52, 3, 9)
  px('#1b1713', 94, 61, 4, 3)
  px('#1b1713', 107, 61, 4, 3)
  const s = clamp(p) * (STOPS.length - 1)
  const i = Math.round(s)
  x.fillStyle = '#f3ead2'
  x.fillRect(60, 90, 420, 104)
  x.fillStyle = '#0f5a43'
  x.fillRect(70, 100, 400, 84)
  x.fillStyle = '#f3ead2'
  x.textAlign = 'center'
  x.font = `800 56px ${UI}`
  x.fillText(STOPS[i], 270, 160)
  STOPS.forEach((_, k) => {
    x.fillStyle = k <= i ? '#ffd97a' : 'rgba(255,255,255,.35)'
    x.fillRect(520 + k * 46, 132, 20, 20)
  })
  bar(x, 'Window Seat', '#1c1733', '#d8c7e8')
}

const seeds = (r => Array.from({ length: 1750 }, () => r()))(rng(9173))
function oracle(x, w, h, p, t) {
  x.fillStyle = '#0c1220'
  x.fillRect(0, 0, w, h)
  const chips = ['Python', 'Machine learning', 'Good first issue', '1 to 3 hours']
  const on = clamp(p * 1.25) * 4
  let cx = 40
  x.textAlign = 'left'
  chips.forEach((c, i) => {
    x.font = `500 27px ${UI}`
    const ww = x.measureText(c).width + 48
    const a = clamp(on - i)
    x.fillStyle = a > 0.3 ? '#ffbe35' : '#1d2740'
    x.beginPath()
    x.roundRect(cx, 84, ww, 58, 29)
    x.fill()
    x.fillStyle = a > 0.3 ? '#1a1204' : '#8fa0c4'
    x.fillText(c, cx + 24, 122)
    cx += ww + 18
  })
  const keep = Math.pow(0.34, on)
  seeds.forEach((s, i) => {
    const c = i % 70
    const r = (i / 70) | 0
    const live = s < keep
    const wob = live && on > 0.4 ? 1 + Math.sin(t * 4 + i) * 0.25 : 1
    x.fillStyle = live ? (on > 3.2 ? '#ffbe35' : '#7ea2ff') : '#1a2338'
    const z = (live ? 9 + on * 1.8 : 7) * wob
    x.fillRect(48 + c * 16 - z / 2 + 4, 186 + r * 21 - z / 2 + 4, z, z)
  })
  bar(x, 'GitOracle')
}

const walk = (() => {
  const r = rng(2024)
  let v = 0.35
  return Array.from({ length: 160 }, (_, i) => {
    const reg = i < 48 ? 0 : i < 92 ? 1 : 2
    v += [-0.0035, 0.0005, 0.0075][reg] + (r() - 0.5) * 0.035
    return [clamp(v, 0.06, 0.95), reg]
  })
})()
function market(x, w, h, p) {
  x.fillStyle = '#0f1512'
  x.fillRect(0, 0, w, h)
  const cols = ['#e0563b', '#d9b25a', '#2fb585']
  const n = Math.max(2, Math.floor(clamp(p * 1.3) * walk.length))
  const X = i => 60 + (i / (walk.length - 1)) * 1080
  const Y = v => 640 - v * 460
  ;[['Bearish', 0, 48], ['Neutral', 48, 92], ['Bullish', 92, 159]].forEach(([name, a, b], i) => {
    if (n <= a) return
    const e = Math.min(n, b)
    x.globalAlpha = 0.14
    x.fillStyle = cols[i]
    x.fillRect(X(a), 130, X(e) - X(a), 530)
    x.globalAlpha = 1
    x.font = `700 32px ${UI}`
    x.textAlign = 'left'
    if (X(e) - X(a) > 130) x.fillText(name, X(a) + 16, 172)
  })
  x.lineWidth = 6
  x.lineJoin = 'round'
  for (let i = 1; i < n; i++) {
    x.strokeStyle = cols[walk[i][1]]
    x.beginPath()
    x.moveTo(X(i - 1), Y(walk[i - 1][0]))
    x.lineTo(X(i), Y(walk[i][0]))
    x.stroke()
  }
  x.fillStyle = '#fff'
  x.beginPath()
  x.arc(X(n - 1), Y(walk[n - 1][0]), 10, 0, 7)
  x.fill()
  x.fillStyle = '#7d8a83'
  x.font = `400 26px ${UI}`
  x.fillText('Illustration, not market data', 60, 706)
  bar(x, 'kse-100-alpha')
}

function files(x, w, h, p) {
  x.fillStyle = '#171a21'
  x.fillRect(0, 0, w, h)
  const list = ['llm-extract', 'giki-transit', 'giki-chronicles', 'spendr']
  const sel = Math.min(3, Math.floor(clamp(p) * 4))
  list.forEach((n, i) => {
    const y = 104 + i * 150
    x.fillStyle = i === sel ? '#ffbe35' : '#222733'
    x.beginPath()
    x.roundRect(50, y, 1100, 124, 14)
    x.fill()
    x.fillStyle = i === sel ? '#7a4d00' : '#5f7bb8'
    x.beginPath()
    x.roundRect(90, y + 34, 78, 58, 6)
    x.roundRect(90, y + 24, 36, 20, 5)
    x.fill()
    x.fillStyle = i === sel ? '#1a1204' : '#d5dae6'
    x.textAlign = 'left'
    x.font = `500 48px ${UI}`
    x.fillText(n, 208, y + 78)
  })
  bar(x, 'projects')
}

function yourMove(x, w, h) {
  board(x, w, h, 0)
  x.fillStyle = '#1b130c'
  x.fillRect(700, 60, 500, 690)
  x.fillStyle = '#ffbe35'
  x.textAlign = 'left'
  x.font = `800 96px ${UI}`
  x.fillText('Your', 736, 370)
  x.fillText('move.', 736, 460)
}

// second laptop
function collabin(x, w, h, p) {
  x.fillStyle = '#dfe5ee'
  x.fillRect(0, 0, w, h)
  const s = i => {
    const v = clamp(p * 7 - i * 0.6)
    return 1 - Math.pow(1 - v, 3)
  }
  const box = (i, c, a, b, ww, hh, r = 12) => {
    const v = s(i)
    x.globalAlpha = v
    x.fillStyle = c
    x.beginPath()
    x.roundRect(a, b + (1 - v) * 60, ww, hh, r)
    x.fill()
    x.globalAlpha = 1
  }
  box(0, '#fff', 60, 90, 740, 610)
  box(1, '#2546a8', 90, 118, 110, 26, 6)
  box(1, '#c5cede', 560, 122, 210, 16, 6)
  box(2, '#1b2440', 90, 190, 360, 40, 6)
  box(2, '#1b2440', 90, 244, 280, 40, 6)
  box(3, '#b9c3d6', 90, 312, 330, 14, 5)
  box(3, '#b9c3d6', 90, 340, 290, 14, 5)
  box(4, '#2546a8', 90, 384, 150, 48, 24)
  box(3, '#a9bdf0', 490, 180, 280, 260)
  for (let i = 0; i < 3; i++) box(5 + i * 0.4, '#e8edf6', 90 + i * 232, 480, 214, 190)
  box(6, '#10131c', 868, 90, 280, 610, 44)
  box(6.4, '#fff', 882, 104, 252, 582, 32)
  box(7, '#2546a8', 902, 150, 212, 150, 18)
  for (let i = 0; i < 4; i++) {
    box(7.4 + i * 0.3, '#a9bdf0', 902, 326 + i * 80, 58, 58, 14)
    box(7.4 + i * 0.3, '#c5cede', 976, 340 + i * 80, 138, 12, 5)
    box(7.4 + i * 0.3, '#e0e6f0', 976, 362 + i * 80, 96, 12, 5)
  }
  bar(x, 'Website and iOS app')
}

function hammerhead(x, w, h, p, t) {
  x.fillStyle = '#f0c23c'
  x.fillRect(0, 0, w, h)
  x.fillStyle = '#2a2d33'
  x.fillRect(0, 520, w, 230)
  x.fillStyle = '#f7f1df'
  const d = p * 2400 + t * 60
  for (let i = 0; i < 8; i++) x.fillRect((((i * 200 - d) % 1600) + 1600) % 1600 - 200, 620, 110, 14)
  x.save()
  x.translate(170 + p * 230, 548 + Math.sin(t * 12) * 1.5)
  x.fillStyle = '#12151b'
  x.beginPath()
  x.moveTo(0, 0)
  x.bezierCurveTo(10, -120, 210, -230, 400, -225)
  x.bezierCurveTo(580, -218, 660, -90, 690, -20)
  x.lineTo(690, 0)
  x.fill()
  x.fillStyle = '#bfe0ea'
  x.beginPath()
  x.moveTo(400, -200)
  x.bezierCurveTo(520, -200, 580, -140, 604, -96)
  x.lineTo(390, -96)
  x.fill()
  x.fillStyle = '#d8402a'
  x.fillRect(40, -62, 632, 16)
  ;[150, 540].forEach(a => {
    x.fillStyle = '#0a0b0e'
    x.beginPath()
    x.arc(a, 4, 52, 0, 7)
    x.fill()
    x.strokeStyle = '#d9dce2'
    x.lineWidth = 6
    for (let k = 0; k < 6; k++) {
      const g = d / 60 + (k * Math.PI) / 6
      x.beginPath()
      x.moveTo(a - Math.cos(g) * 36, 4 - Math.sin(g) * 36)
      x.lineTo(a + Math.cos(g) * 36, 4 + Math.sin(g) * 36)
      x.stroke()
    }
  })
  x.restore()
  x.fillStyle = '#12151b'
  x.textAlign = 'left'
  x.font = `800 84px ${UI}`
  x.fillText('Team Hammerhead', 60, 170)
  bar(x, 'Shell Eco-marathon 2027', '#12151b', '#f0c23c')
}

export const MAIN = { code, chess, bill, train, oracle, market, files, yourMove }
export const SIDE = { collabin, hammerhead }
