// Every static texture in the room is painted here on 2D canvases.
import * as THREE from 'three'

export function rng(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

export function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

export function texture(c, repeat) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 16
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...repeat)
  }
  return t
}

// For canvases that are repainted while the page runs. Uploading a canvas as an sRGB
// texture takes a slow path in the browser (about 30 ms on integrated graphics), so it is
// uploaded raw and its colour is decoded in the shader instead.
export function live(mat) {
  mat.map.colorSpace = THREE.NoColorSpace
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec4 texel = texture2D( map, vMapUv );
      texel.rgb = mix( pow( ( texel.rgb + 0.055 ) / 1.055, vec3( 2.4 ) ), texel.rgb / 12.92, vec3( lessThanEqual( texel.rgb, vec3( 0.04045 ) ) ) );
      diffuseColor *= texel;`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 0.;')
  }
  mat.customProgramCacheKey = () => 'live-canvas'
  return mat
}

export function wood({ base = '#8a5227', dark = '#4b2710', light = '#b97a3f', seed = 7, w = 1024, h = 512, lines = 260 } = {}) {
  const [c, x] = canvas(w, h)
  const r = rng(seed)
  x.fillStyle = base
  x.fillRect(0, 0, w, h)
  for (let i = 0; i < lines; i++) {
    const y = r() * h
    x.strokeStyle = r() > 0.45 ? dark : light
    x.globalAlpha = 0.05 + r() * 0.16
    x.lineWidth = 0.6 + r() * 3
    x.beginPath()
    const a = r() * 9
    const p = r() * 6
    for (let i = 0; i <= 16; i++) x.lineTo((i / 16) * w, y + Math.sin((i / 16) * 5 + p) * a)
    x.stroke()
  }
  x.globalAlpha = 1
  return c
}

// ---------- chess piece silhouettes, unit box, y up, centred on x ----------
export function knightPath(p) {
  p.moveTo(-0.38, 0)
  p.lineTo(0.38, 0)
  p.lineTo(0.38, 0.09)
  p.quadraticCurveTo(0.3, 0.13, 0.31, 0.2)
  p.quadraticCurveTo(0.33, 0.34, 0.07, 0.56)
  p.quadraticCurveTo(0.16, 0.64, 0.25, 0.57)
  p.lineTo(0.34, 0.6)
  p.quadraticCurveTo(0.42, 0.68, 0.37, 0.74)
  p.lineTo(0.2, 0.92)
  p.lineTo(0.09, 1.09)
  p.lineTo(-0.01, 0.97)
  p.quadraticCurveTo(-0.37, 0.86, -0.36, 0.44)
  p.quadraticCurveTo(-0.36, 0.26, -0.3, 0.16)
  p.quadraticCurveTo(-0.3, 0.12, -0.38, 0.09)
  p.lineTo(-0.38, 0)
}

const poly = (p, pts) => {
  p.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1])
  p.closePath()
}
const base = p => {
  p.rect(-0.34, 0, 0.68, 0.11)
  p.rect(-0.27, 0.11, 0.54, 0.07)
}
const PATHS = {
  p(p) {
    base(p)
    poly(p, [-0.2, 0.18, 0.2, 0.18, 0.08, 0.52, -0.08, 0.52])
    p.rect(-0.16, 0.5, 0.32, 0.06)
    p.moveTo(0.16, 0.68)
    p.arc(0, 0.68, 0.16, 0, 7)
  },
  r(p) {
    base(p)
    poly(p, [-0.22, 0.18, 0.22, 0.18, 0.18, 0.62, -0.18, 0.62])
    p.rect(-0.27, 0.62, 0.54, 0.12)
    p.rect(-0.27, 0.74, 0.13, 0.11)
    p.rect(-0.065, 0.74, 0.13, 0.11)
    p.rect(0.14, 0.74, 0.13, 0.11)
  },
  n: knightPath,
  b(p) {
    base(p)
    poly(p, [-0.2, 0.18, 0.2, 0.18, 0.09, 0.46, -0.09, 0.46])
    p.moveTo(0.18, 0.63)
    p.ellipse(0, 0.63, 0.18, 0.23, 0, 0, 7)
    p.moveTo(0.06, 0.91)
    p.arc(0, 0.91, 0.06, 0, 7)
  },
  q(p) {
    base(p)
    poly(p, [-0.22, 0.18, 0.22, 0.18, 0.2, 0.44, 0.38, 0.9, 0.18, 0.66, 0.1, 0.98, 0, 0.68, -0.1, 0.98, -0.18, 0.66, -0.38, 0.9, -0.2, 0.44])
  },
  k(p) {
    base(p)
    poly(p, [-0.2, 0.18, 0.2, 0.18, 0.15, 0.5, 0.29, 0.76, 0.1, 0.82, -0.1, 0.82, -0.29, 0.76, -0.15, 0.5])
    p.rect(-0.045, 0.82, 0.09, 0.24)
    p.rect(-0.12, 0.9, 0.24, 0.08)
  }
}

export function drawPiece(x, type, cx, bottom, size, fill, stroke, lw = 0.04) {
  x.save()
  x.translate(cx, bottom)
  x.scale(size, -size)
  x.beginPath()
  PATHS[type](x)
  if (stroke) {
    x.strokeStyle = stroke
    x.lineWidth = lw * 2
    x.lineJoin = 'round'
    x.stroke()
  }
  x.fillStyle = fill
  x.fill()
  x.restore()
}

// ---------- the painted club sign ----------
export function signFace() {
  const S = 1024
  const [c, x] = canvas(S, S)
  const r = rng(5)
  x.fillStyle = '#cfcabd'
  x.fillRect(0, 0, S, S)
  for (let i = 0; i < 240; i++) {
    x.strokeStyle = r() > 0.5 ? '#e6e1d4' : '#b3ada0'
    x.globalAlpha = 0.12 + r() * 0.16
    x.lineWidth = 5 + r() * 24
    const y = r() * S
    const a = r() * S
    x.beginPath()
    x.moveTo(a - 220, y)
    x.quadraticCurveTo(a, y + (r() - 0.5) * 30, a + 240, y + (r() - 0.5) * 24)
    x.stroke()
  }
  // leafy brushed border
  const greens = ['#0d5a43', '#0f6b50', '#17805f', '#0a4735', '#2b8d6c']
  for (let i = 0; i < 1700; i++) {
    const a = r() * Math.PI * 2
    const d = 512 - Math.pow(r(), 1.5) * (54 + Math.sin(a * 7) * 12 + Math.sin(a * 23) * 9)
    x.fillStyle = greens[(r() * 5) | 0]
    x.globalAlpha = 0.55 + r() * 0.4
    x.beginPath()
    x.ellipse(512 + Math.cos(a) * d, 512 + Math.sin(a) * d, 7 + r() * 15, 5 + r() * 8, r() * 6, 0, 7)
    x.fill()
  }
  x.globalAlpha = 1
  // the rook made of three bars
  x.fillStyle = '#12382c'
  x.save()
  x.translate(735, 455)
  x.rotate(0.07)
  x.fillRect(-125, -50, 250, 58)
  x.fillRect(-125, -84, 60, 40)
  x.fillRect(-28, -84, 60, 40)
  x.fillRect(65, -84, 60, 40)
  x.fillRect(-125, 32, 205, 52)
  x.fillRect(-125, 108, 160, 52)
  x.restore()
  return c
}

// ---------- wall prints. t advances in stop-motion steps while in view ----------
function figure(x, px, py, s, robe, skin = '#c99a6b', hat, bob = 0, arm = 0) {
  x.save()
  x.translate(px, py + bob)
  x.scale(s, s)
  x.fillStyle = robe
  x.beginPath()
  x.moveTo(-24, 0)
  x.quadraticCurveTo(-26, -52, -9, -68)
  x.lineTo(9, -68)
  x.quadraticCurveTo(26, -52, 24, 0)
  x.fill()
  if (arm) {
    x.strokeStyle = robe
    x.lineWidth = 9
    x.lineCap = 'round'
    x.beginPath()
    x.moveTo(arm > 0 ? 8 : -8, -56)
    x.lineTo(arm * 34, -48 - Math.abs(arm) * 4 + bob * 3)
    x.stroke()
    x.fillStyle = skin
    x.beginPath()
    x.arc(arm * 36, -48 - Math.abs(arm) * 4 + bob * 3, 5, 0, 7)
    x.fill()
  }
  x.fillStyle = skin
  x.beginPath()
  x.arc(0, -79, 11, 0, 7)
  x.fill()
  if (hat) {
    x.fillStyle = hat
    x.beginPath()
    x.ellipse(0, -88, 14, 8, 0, 0, 7)
    x.fill()
  }
  x.restore()
}

function grid(x, px, py, w, n, a, b, line) {
  const s = w / n
  for (let i = 0; i < n * n; i++) {
    x.fillStyle = ((i % n) + ((i / n) | 0)) % 2 ? a : b
    x.fillRect(px + (i % n) * s, py + ((i / n) | 0) * s, s + 0.5, s + 0.5)
  }
  if (line) {
    x.strokeStyle = line
    x.lineWidth = 2
    x.strokeRect(px, py, w, w)
  }
}

function hopper(x, px, py, w, n, t, seed, colors) {
  const r = rng(seed)
  const s = w / n
  for (let i = 0; i < 10; i++) {
    const type = 'prnbqk'[(r() * 6) | 0]
    const col = (r() * n) | 0
    const row = (r() * n) | 0
    const moved = (t + i) % 10 === 0 ? -s * 0.35 : 0
    drawPiece(x, type, px + (col + 0.5) * s, py + (row + 0.92) * s + moved, s * 0.78, colors[i % 2])
  }
}

function aged(x, w, h, color, edge) {
  x.fillStyle = color
  x.fillRect(0, 0, w, h)
  const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.7)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, edge)
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
}

const bobs = (t, i) => (((t + i * 3) >> 1) % 2 ? -3 : 0)

export const PRINTS = {
  // lamp-lit room
  lamp: [300, 330, (x, w, h, t) => {
    aged(x, w, h, '#2b2110', 'rgba(0,0,0,.8)')
    const g = x.createRadialGradient(150, 190, 4, 150, 190, 130 + (t % 3) * 7)
    g.addColorStop(0, 'rgba(255,214,120,.95)')
    g.addColorStop(1, 'rgba(255,170,60,0)')
    x.fillStyle = g
    x.fillRect(0, 0, w, h)
    ;[40, 84, 218, 262].forEach((p, i) => figure(x, p, 285, 1.15, '#1c140a', '#a87d45', '#120c06', bobs(t, i), i < 2 ? 0.8 : -0.8))
    x.fillStyle = '#5a4018'
    x.fillRect(98, 226, 104, 12)
    drawPiece(x, 'k', 130, 226, 30, '#e8c67d')
    drawPiece(x, 'q', 168, 226, 30, '#1a1208')
  }],
  // oval court scene
  court: [440, 350, (x, w, h, t) => {
    aged(x, w, h, '#7d4a1f', 'rgba(40,14,0,.75)')
    x.strokeStyle = '#c98b42'
    x.lineWidth = 7
    x.beginPath()
    x.ellipse(220, 175, 196, 150, 0, 0, 7)
    x.stroke()
    x.fillStyle = '#4e2a12'
    x.beginPath()
    x.ellipse(220, 175, 188, 142, 0, 0, 7)
    x.fill()
    ;['#a8622c', '#7d2f1c', '#c08a45', '#93502a', '#6d3a1a'].forEach((c, i) => figure(x, 92 + i * 64, 250 + (i % 2) * 16, 1.25, c, '#d7a565', i % 2 ? '#e0b768' : '#3b1d0c', bobs(t, i), i === 1 ? 0.8 : i === 3 ? -0.8 : 0))
    grid(x, 190, 226, 60, 6, '#d8a65c', '#5b3216')
  }],
  // Persian miniature
  miniature: [440, 780, (x, w, h, t) => {
    aged(x, w, h, '#c98a3c', 'rgba(90,40,0,.55)')
    x.strokeStyle = '#8a4b17'
    x.lineWidth = 6
    x.strokeRect(20, 20, w - 40, h - 40)
    x.fillStyle = '#e3b368'
    x.fillRect(36, 36, w - 72, 128)
    x.strokeStyle = '#3a2410'
    x.lineWidth = 3.5
    x.lineCap = 'round'
    const r = rng(12)
    for (let l = 0; l < 3; l++) {
      for (let i = 0; i < 12; i++) {
        const px = 58 + i * 28
        const py = 70 + l * 34
        x.beginPath()
        x.moveTo(px + 22, py - r() * 14)
        x.quadraticCurveTo(px + 12, py + 11, px, py - r() * 5)
        x.stroke()
        if (r() > 0.5) x.fillRect(px + 8, py + 11, 4, 4)
      }
    }
    x.fillStyle = '#d0762b'
    x.fillRect(36, 176, w - 72, 380)
    x.fillStyle = '#eab95e'
    ;[90, 350].forEach(px => {
      x.beginPath()
      x.moveTo(px - 40, 370)
      x.quadraticCurveTo(px - 34, 250, px, 210 + (t % 2) * 6)
      x.quadraticCurveTo(px + 34, 250, px + 40, 370)
      x.fill()
    })
    figure(x, 90, 520, 1.95, '#7b2d1d', '#e0b27a', '#f0ddb0', bobs(t, 0), 1)
    figure(x, 350, 520, 1.95, '#2d4a4a', '#e0b27a', '#f0ddb0', bobs(t, 1), -1)
    grid(x, 142, 330, 156, 8, '#eec77c', '#dfa955', '#6a3510')
    x.strokeStyle = '#6a3510'
    x.lineWidth = 1.5
    for (let i = 1; i < 8; i++) {
      x.beginPath()
      x.moveTo(142 + i * 19.5, 330)
      x.lineTo(142 + i * 19.5, 486)
      x.moveTo(142, 330 + i * 19.5)
      x.lineTo(298, 330 + i * 19.5)
      x.stroke()
    }
    hopper(x, 142, 330, 156, 8, t, 9, ['#6b1d10', '#1d2f30'])
    x.fillStyle = '#6f5a2a'
    x.fillRect(36, 568, w - 72, 176)
    x.fillStyle = '#b98b43'
    for (let i = 0; i < 90; i++) {
      x.beginPath()
      x.arc(52 + (i % 15) * 24, 586 + ((i / 15) | 0) * 28, 5, 0, 7)
      x.fill()
    }
  }],
  // coloured engraving with the red flag
  engraving: [540, 510, (x, w, h, t) => {
    aged(x, w, h, '#d2b06a', 'rgba(110,70,10,.5)')
    x.fillStyle = '#a9b295'
    x.fillRect(34, 34, w - 68, 210)
    x.fillStyle = '#c9a15a'
    x.fillRect(34, 200, w - 68, 230)
    x.fillStyle = '#b3261c'
    x.beginPath()
    x.moveTo(412, 78)
    x.lineTo(500, 70 + (t % 2) * 6)
    x.lineTo(500, 150 - (t % 2) * 6)
    x.lineTo(412, 158)
    x.fill()
    x.fillStyle = '#4a3214'
    x.fillRect(406, 70, 6, 200)
    ;['#3c4a56', '#6d2a1f', '#8b7a45', '#2f3b34', '#7a4a26', '#424a63'].forEach((c, i) => figure(x, 86 + i * 74, 344 + Math.abs(i - 2.5) * 5, 1.55, c, '#d9a877', ['#2a1c10', '#e9dcc0'][i % 2], bobs(t, i), i < 3 ? 0.9 : -0.9))
    x.fillStyle = '#5b3516'
    x.fillRect(120, 336, 300, 20)
    x.fillRect(140, 356, 14, 66)
    x.fillRect(386, 356, 14, 66)
    'rnkqp'.split('').forEach((p, i) => drawPiece(x, p, 206 + i * 32, 336 + ((t + i) % 5 === 0 ? -9 : 0), 34, i % 2 ? '#f0e2bd' : '#1d130a'))
    x.strokeStyle = '#4a3214'
    x.lineWidth = 3
    x.strokeRect(34, 34, w - 68, 396)
    x.lineWidth = 2
    x.beginPath()
    x.moveTo(150, 462)
    x.lineTo(390, 462)
    x.moveTo(190, 476)
    x.lineTo(350, 476)
    x.stroke()
  }],
  // black and white board with robed players
  robes: [600, 400, (x, w, h, t) => {
    aged(x, w, h, '#b9b6ac', 'rgba(20,20,20,.55)')
    x.fillStyle = '#4b4a46'
    x.fillRect(24, 24, w - 48, h - 48)
    grid(x, 200, 76, 200, 8, '#26251f', '#e6e3d8', '#111')
    hopper(x, 200, 76, 200, 8, t, 21, ['#77736a', '#a9a498'])
    ;[72, 140, 460, 528].forEach((p, i) => figure(x, p, 356, 2.35, ['#cfccc1', '#a5a298'][i % 2], '#7d7a70', '#ebe8dd', bobs(t, i), i === 1 ? 0.95 : i === 2 ? -0.95 : 0))
  }],
  // men playing in a park
  park: [600, 480, (x, w, h, t) => {
    aged(x, w, h, '#8f8d84', 'rgba(10,10,10,.6)')
    const r = rng(77)
    for (let i = 0; i < 260; i++) {
      const v = 60 + r() * 120
      x.fillStyle = `rgba(${v},${v},${v * 0.96},.5)`
      x.beginPath()
      x.arc(r() * w, r() * 210, 8 + r() * 24, 0, 7)
      x.fill()
    }
    x.fillStyle = '#5f5d56'
    x.fillRect(0, 330, w, 150)
    figure(x, 210, 420, 2.5, '#22211e', '#8d8a80', '#161513', bobs(t, 0), 0.9)
    figure(x, 372, 420, 2.5, '#2d2c28', '#8d8a80', '#d2cfc4', bobs(t, 1), -0.9)
    x.fillStyle = '#1b1a17'
    x.fillRect(246, 322, 92, 9)
    x.fillRect(286, 330, 10, 90)
    drawPiece(x, 'r', 270, 322, 30, '#efece1')
    drawPiece(x, 'n', 314, 322 + (t % 6 === 0 ? -8 : 0), 30, '#0e0d0b')
    x.fillStyle = '#121110'
    x.fillRect(432, 0, 40, h)
    x.fillRect(536, 0, 34, h)
  }]
}

export function knightPoster() {
  const [c, x] = canvas(640, 900)
  const g = x.createLinearGradient(0, 0, 420, 800)
  g.addColorStop(0, '#8d1510')
  g.addColorStop(0.5, '#c8321a')
  g.addColorStop(0.8, '#e8882d')
  g.addColorStop(1, '#f0b455')
  x.fillStyle = g
  x.fillRect(0, 0, 640, 900)
  const l = x.createRadialGradient(520, 560, 10, 520, 560, 300)
  l.addColorStop(0, 'rgba(255,214,120,.9)')
  l.addColorStop(1, 'rgba(255,190,90,0)')
  x.fillStyle = l
  x.fillRect(0, 0, 640, 900)
  for (let r = 0; r < 3; r++) {
    for (let i = -1; i < 7; i++) {
      x.fillStyle = (i + r) % 2 ? '#a32a18' : '#f1d3ab'
      const y = 740 + r * 54
      x.beginPath()
      x.moveTo(i * 120 - r * 22, y)
      x.lineTo(i * 120 + 120 - r * 14, y)
      x.lineTo(i * 120 + 120 - r * 6, y + 56)
      x.lineTo(i * 120 - r * 30, y + 56)
      x.fill()
    }
  }
  drawPiece(x, 'k', 548, 748, 190, '#d5732a')
  return c
}

// the notepad carries his skills, one list a page
const NOTES = [
  ['languages', ['Python', 'C++ and C', 'SQL', 'R', 'TypeScript', 'JavaScript', 'HTML + CSS']],
  ['machine learning', ['Scikit-learn', 'XGBoost', 'LightGBM', 'BiLSTM, SVM', 'Transformers', 'NLP, NER']],
  ['ship it', ['Prefect, Deepchecks', 'GitHub Actions', 'Pandas, NumPy', 'React, Vite', 'Flask, REST', 'Postgres, Firebase', 'Streamlit, Plotly']]
]
export function notePage(kind) {
  const [c, x] = canvas(640, 860)
  x.fillStyle = '#efe9d8'
  x.fillRect(0, 0, 640, 860)
  x.strokeStyle = 'rgba(70,100,130,.25)'
  x.lineWidth = 2
  for (let y = 172; y < 850; y += 92) {
    x.beginPath()
    x.moveTo(0, y)
    x.lineTo(640, y)
    x.stroke()
  }
  const [title, items] = NOTES[kind]
  x.fillStyle = '#a33321'
  x.font = '86px "Gochi Hand"'
  x.fillText(title, 44, 108)
  x.fillStyle = '#1d2b45'
  x.font = '74px "Gochi Hand"'
  items.forEach((t, i) => x.fillText(t, 64, 240 + i * 92))
  if (kind === 0) drawPiece(x, 'n', 520, 800, 170, '#1d2b45')
  if (kind === 1) {
    x.strokeStyle = '#1d2b45'
    x.lineWidth = 3
    const P = [3, 4, 2].map((n, i) => Array.from({ length: n }, (_, j) => [452 + i * 66, 650 + (j - (n - 1) / 2) * 56]))
    for (let i = 0; i < 2; i++) P[i].forEach(p => P[i + 1].forEach(q => {
      x.beginPath()
      x.moveTo(...p)
      x.lineTo(...q)
      x.stroke()
    }))
    P.flat().forEach(([p, q]) => {
      x.fillStyle = '#efe9d8'
      x.beginPath()
      x.arc(p, q, 14, 0, 7)
      x.fill()
      x.stroke()
    })
  }
  return c
}

// ---------- things from the desk photo ----------
// the painting: a white and yellow classic on teal, under red, pink and blue swells
export function carPainting() {
  const [c, x] = canvas(744, 1000)
  const fill = (col, pts) => {
    x.fillStyle = col
    x.beginPath()
    pts()
    x.fill()
  }
  x.fillStyle = '#ecc3b4'
  x.fillRect(0, 0, 744, 1000)
  fill('#b81f1c', () => {
    x.moveTo(0, 0)
    x.lineTo(744, 0)
    x.lineTo(744, 120)
    x.bezierCurveTo(560, 90, 500, 330, 200, 350)
    x.bezierCurveTo(90, 356, 50, 330, 0, 340)
  })
  fill('#2c6fa6', () => {
    x.moveTo(744, 330)
    x.bezierCurveTo(560, 330, 560, 520, 400, 600)
    x.lineTo(744, 800)
  })
  fill('#57b6c0', () => {
    x.moveTo(0, 590)
    x.bezierCurveTo(200, 560, 380, 640, 744, 600)
    x.lineTo(744, 860)
    x.lineTo(0, 860)
  })
  x.fillStyle = '#e9c21c'
  x.fillRect(0, 838, 744, 162)
  x.fillStyle = '#23211f'
  x.fillRect(0, 830, 744, 9)
  // the car
  const body = () => {
    x.moveTo(96, 772)
    x.bezierCurveTo(84, 690, 130, 640, 196, 622)
    x.bezierCurveTo(250, 540, 340, 528, 408, 540)
    x.bezierCurveTo(460, 556, 494, 600, 520, 640)
    x.bezierCurveTo(600, 646, 660, 670, 668, 740)
    x.lineTo(660, 782)
    x.lineTo(110, 790)
    x.closePath()
  }
  fill('#f2ece2', body)
  x.save()
  x.beginPath()
  body()
  x.clip()
  fill('#ecc51d', () => {
    x.moveTo(352, 800)
    x.lineTo(380, 640)
    x.lineTo(700, 620)
    x.lineTo(700, 800)
  })
  x.restore()
  x.strokeStyle = '#1b1a1a'
  x.lineWidth = 6
  x.beginPath()
  body()
  x.stroke()
  fill('#2b3036', () => {
    x.moveTo(232, 632)
    x.quadraticCurveTo(268, 566, 330, 560)
    x.lineTo(338, 634)
    x.closePath()
    x.moveTo(352, 634)
    x.lineTo(346, 559)
    x.quadraticCurveTo(430, 556, 470, 632)
    x.closePath()
  })
  x.beginPath()
  x.moveTo(352, 640)
  x.lineTo(346, 780)
  x.moveTo(492, 640)
  x.quadraticCurveTo(510, 720, 480, 780)
  x.stroke()
  ;[[214, 790], [560, 780]].forEach(([a, b]) => [[62, '#1b1a1a'], [40, '#efe9dc'], [24, '#2b2b2c']].forEach(([r, col]) => fill(col, () => x.arc(a, b, r, 0, 7))))
  fill('#d8452a', () => x.rect(100, 720, 40, 18))
  // brush marks
  const r = rng(29)
  for (let i = 0; i < 500; i++) {
    x.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(40,10,0,.06)'
    x.lineWidth = 2 + r() * 6
    const a = r() * 744
    const b = r() * 1000
    x.beginPath()
    x.moveTo(a, b)
    x.lineTo(a + 30 + r() * 50, b + (r() - 0.5) * 14)
    x.stroke()
  }
  return c
}

export function cardboard(seed) {
  const [c, x] = canvas(512, 512)
  const r = rng(seed)
  const piece = (cx, cy, w, h, col) => {
    x.save()
    x.translate(cx, cy)
    x.rotate((r() - 0.5) * 0.3)
    x.beginPath()
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2
      const q = 1 / Math.max(Math.abs(Math.cos(a)) / w, Math.abs(Math.sin(a)) / h)
      x.lineTo(Math.cos(a) * q + (r() - 0.5) * 22, Math.sin(a) * q + (r() - 0.5) * 22)
    }
    x.closePath()
    x.fillStyle = col
    x.fill()
    x.clip()
    for (let y = -h - 20; y < h + 20; y += 11) {
      x.fillStyle = 'rgba(82,52,26,.42)'
      x.fillRect(-w - 30, y, w * 2 + 60, 4)
      x.fillStyle = 'rgba(255,236,200,.28)'
      x.fillRect(-w - 30, y + 5, w * 2 + 60, 3)
    }
    x.restore()
  }
  piece(180, 250, 130, 160, '#b8946a')
  piece(350, 230, 120, 170, '#c6a67c')
  const bow = (a, b, s, col) => {
    x.save()
    x.translate(a, b)
    x.scale(s, s)
    x.strokeStyle = x.fillStyle = col
    x.lineWidth = 9
    x.lineCap = 'round'
    ;[-1, 1].forEach(d => {
      x.beginPath()
      x.moveTo(0, 0)
      x.bezierCurveTo(d * 30, -52, d * 96, -34, d * 62, 2)
      x.bezierCurveTo(d * 44, 20, d * 18, 10, 0, 0)
      x.stroke()
      x.beginPath()
      x.moveTo(0, 0)
      x.quadraticCurveTo(d * 10, 50, d * 34, 92)
      x.stroke()
    })
    x.fillRect(-10, -10, 20, 20)
    x.restore()
  }
  if (seed === 3) {
    bow(200, 215, 1, '#1b1716')
    bow(370, 200, 0.85, '#a8794a')
    bow(110, 330, 0.75, '#c49a63')
  } else bow(310, 190, 1.05, '#1b1716')
  return c
}

export function label(text, bg, fg, ratio) {
  const [c, x] = canvas(Math.round(128 * ratio), 128)
  x.fillStyle = bg
  x.fillRect(0, 0, c.width, 128)
  x.fillStyle = fg
  x.font = '900 78px "Inter Variable"'
  x.textBaseline = 'middle'
  x.textAlign = 'center'
  x.fillText(text, c.width / 2, 68)
  return c
}

export function poeticsTop() {
  const [c, x] = canvas(720, 500)
  x.fillStyle = '#1f7f83'
  x.fillRect(0, 0, 720, 500)
  x.strokeStyle = '#155f63'
  x.lineWidth = 5
  for (let i = 0; i < 24; i++) {
    x.beginPath()
    for (let a = 30; a <= 690; a += 20) x.lineTo(a, 30 + i * 20 + Math.sin(a / 40 + i) * 3)
    x.stroke()
  }
  x.fillStyle = '#eaf4ee'
  x.textAlign = 'center'
  x.font = '900 92px "Inter Variable"'
  x.fillText('POETICS', 360, 262)
  x.font = '600 36px "Inter Variable"'
  x.fillText('Aristotle', 360, 314)
  return c
}

// what years on a wall do to a print: ink that never lay flat, stains, creases, worn edges
let worn
export function age(x, w, h, k = 1) {
  if (!worn) {
    // kept in ordinary memory: reading pixels back must not wait for the graphics card
    const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 })
    const g = c.getContext('2d', { willReadFrequently: true })
    const r = rng(404)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 90; i++) {
      const [a, b, q] = [r() * 1024, r() * 1024, 40 + r() * 220]
      const d = g.createRadialGradient(a, b, 0, a, b, q)
      d.addColorStop(0, `rgba(${r() > 0.5 ? '120,84,40' : '60,52,60'},${0.03 + r() * 0.07})`)
      d.addColorStop(1, 'rgba(90,70,50,0)')
      g.fillStyle = d
      g.fillRect(a - q, b - q, q * 2, q * 2)
    }
    const px = g.getImageData(0, 0, 1024, 1024)
    for (let i = 0; i < px.data.length; i += 4) {
      const n = (r() + r() - 1) * 34
      for (let j = 0; j < 3; j++) px.data[i + j] += n - 12
    }
    g.putImageData(px, 0, 0)
    for (let i = 0; i < 9; i++) {
      const [a, b, t] = [r() * 1024, r() * 1024, r() * 6.3]
      for (const [o, col] of [[0, 'rgba(60,40,20,.22)'], [2, 'rgba(255,255,255,.4)']]) {
        g.strokeStyle = col
        g.lineWidth = 1.6
        g.beginPath()
        g.moveTo(a + o, b + o)
        g.quadraticCurveTo(a + Math.cos(t) * 160 + 20, b + Math.sin(t) * 160, a + Math.cos(t) * 330 + o, b + Math.sin(t) * 330 + o)
        g.stroke()
      }
    }
    const e = g.createRadialGradient(512, 512, 420, 512, 512, 740)
    e.addColorStop(0, 'rgba(70,45,20,0)')
    e.addColorStop(1, 'rgba(70,45,20,.5)')
    g.fillStyle = e
    g.fillRect(0, 0, 1024, 1024)
    worn = c
  }
  x.save()
  x.globalCompositeOperation = 'multiply'
  x.globalAlpha = k
  x.drawImage(worn, 0, 0, w, h)
  x.restore()
}
export const weathered = (c, k = 1) => {
  age(c.getContext('2d'), c.width, c.height, k)
  return c
}
