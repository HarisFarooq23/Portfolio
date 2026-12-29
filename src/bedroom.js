// Everything in room 105 beyond the desk, placed from the photo taken at the door:
// bed, jerseys, curtain, dresser and mirror, coats under the second yellow tube, fan.
import * as THREE from 'three'
import * as art from './art.js'
import { surf, timber, phone } from './surface.js'
import { SPIN } from './render.js'
import { V, kit, paint, surface, softDot, lerp, span, ease } from './kit.js'
import { FLOOR, DOOR } from './hall.js'

const CEIL = 13
const TUBE = '#ffcf86'
const LEFT = -3 // the desk's wall
const RIGHT = 17
const NEAR = -5.7 // the door's wall
const FAR = 22

const shade = (x, w, h, a = 0.2) => {
  const g = x.createLinearGradient(0, 0, w, 0)
  ;[[0, a], [0.18, 0], [0.4, a * 0.5], [0.55, 0], [0.8, a * 0.6], [1, a * 1.2]].forEach(([p, v]) => g.addColorStop(p, `rgba(40,30,50,${v})`))
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
}

// a shirt on a hanger, cut out of the canvas
function shirt({ body, sleeve, trim, draw, open }) {
  const [c, x] = art.canvas(640, 800)
  x.strokeStyle = '#5fae9b'
  x.lineWidth = 9
  x.lineCap = 'round'
  x.beginPath()
  x.arc(320, 34, 20, 2.6, 7.2)
  x.lineTo(320, 78)
  x.moveTo(190, 126)
  x.lineTo(320, 76)
  x.lineTo(450, 126)
  x.stroke()
  const torso = () => {
    x.beginPath()
    x.moveTo(238, 92)
    x.lineTo(150, 128)
    x.lineTo(128, 330)
    x.quadraticCurveTo(140, 560, 118, 752)
    x.quadraticCurveTo(320, 800, 524, 752)
    x.quadraticCurveTo(500, 560, 512, 330)
    x.lineTo(490, 128)
    x.lineTo(402, 92)
    x.quadraticCurveTo(320, open ? 190 : 250, 238, 92)
    x.closePath()
  }
  ;[1, -1].forEach(s => {
    x.save()
    x.translate(320, 0)
    x.scale(s, 1)
    x.beginPath()
    x.moveTo(84, 92)
    x.lineTo(180, 128)
    x.quadraticCurveTo(262, 210, 296, 400)
    x.lineTo(196, 428)
    x.lineTo(150, 300)
    x.closePath()
    x.fillStyle = sleeve
    x.fill()
    x.strokeStyle = trim
    x.lineWidth = 9
    x.beginPath()
    x.moveTo(292, 392)
    x.lineTo(198, 418)
    x.stroke()
    x.restore()
  })
  torso()
  x.fillStyle = body
  x.fill()
  x.save()
  x.clip()
  draw(x)
  shade(x, 640, 800, 0.24)
  const r = art.rng(15)
  for (let i = 0; i < 16; i++) {
    x.strokeStyle = r() > 0.5 ? 'rgba(60,50,70,.10)' : 'rgba(255,255,255,.3)'
    x.lineWidth = 6 + r() * 16
    const a = 130 + r() * 380
    x.beginPath()
    x.moveTo(a, 180 + r() * 200)
    x.quadraticCurveTo(a + (r() - 0.5) * 60, 480, a + (r() - 0.5) * 90, 790)
    x.stroke()
  }
  x.restore()
  x.strokeStyle = trim
  x.lineWidth = 11
  x.beginPath()
  x.moveTo(238, 92)
  x.quadraticCurveTo(320, open ? 190 : 250, 402, 92)
  x.stroke()
  return c
}
const tigers = () => shirt({
  body: '#eeebe6', sleeve: '#1b2340', trim: '#c2454b',
  draw(x) {
    x.save()
    x.translate(330, 400)
    x.rotate(-0.12)
    x.textAlign = 'center'
    x.font = '176px "Gochi Hand"'
    x.lineWidth = 12
    x.strokeStyle = '#1b2340'
    x.strokeText('Tigers', 0, 0)
    x.fillStyle = '#b5303c'
    x.fillText('Tigers', 0, 0)
    x.font = '800 42px "Inter Variable"'
    x.fillStyle = '#1b2340'
    x.fillText('DETROIT', 40, -128)
    x.restore()
    x.fillStyle = '#1b2340'
    x.font = '800 96px "Inter Variable"'
    x.fillText('D', 420, 540)
  }
})
const buttoned = () => shirt({
  body: '#f1eee4', sleeve: '#f1eee4', trim: '#8e1f35', open: true,
  draw(x) {
    x.fillStyle = '#8e1f35'
    ;[[118, 420, 44, 380], [480, 420, 44, 380], [120, 90, 86, 74], [434, 90, 86, 74]].forEach(q => x.fillRect(...q))
    x.fillRect(312, 120, 6, 680)
    x.fillRect(336, 120, 6, 680)
    x.font = '78px "Gochi Hand"'
    x.lineWidth = 8
    x.strokeStyle = '#2a1a2c'
    x.save()
    x.rotate(-0.04)
    ;[['Red', 196], ['Wings', 340]].forEach(([t, a]) => {
      x.strokeText(t, a, 390)
      x.fillText(t, a, 390)
    })
    x.restore()
    x.fillStyle = '#d8d2c4'
    for (let i = 0; i < 6; i++) {
      x.beginPath()
      x.arc(327, 220 + i * 96, 8, 0, 7)
      x.fill()
    }
  }
})

function floral() {
  const [c, x] = art.canvas(1024, 1024)
  const r = art.rng(77)
  x.fillStyle = '#2a4488'
  x.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 46; i++) {
    let px = r() * 1024
    let py = r() * 1024
    let a = r() * 6.28
    x.strokeStyle = ['#8fb3b0', '#c9d3cf', '#5f8a96'][i % 3]
    x.lineWidth = 3.5
    x.beginPath()
    x.moveTo(px, py)
    const pts = []
    for (let n = 0; n < 9; n++) {
      a += (r() - 0.5) * 1.1
      px += Math.cos(a) * 26
      py += Math.sin(a) * 26
      x.lineTo(px, py)
      pts.push([px, py, a])
    }
    x.stroke()
    pts.forEach(([qx, qy, b], n) => {
      x.save()
      x.translate(qx, qy)
      x.rotate(b + (n % 2 ? 1 : -1))
      x.fillStyle = ['#7fa8a6', '#a9c4bf', '#48798a'][n % 3]
      x.beginPath()
      x.ellipse(15, 0, 15, 6, 0, 0, 7)
      x.fill()
      x.restore()
    })
    x.save()
    x.translate(px, py)
    for (let n = 0; n < 6; n++) {
      x.rotate(Math.PI / 3)
      x.fillStyle = i % 2 ? '#e5a7a0' : '#e8dccb'
      x.beginPath()
      x.ellipse(15, 0, 15, 9, 0, 0, 7)
      x.fill()
    }
    x.fillStyle = '#c77b3e'
    x.beginPath()
    x.arc(0, 0, 7, 0, 7)
    x.fill()
    x.restore()
  }
  return c
}

// what the mirror sees: the tube, the coats and the yellow wall behind you
function reflection() {
  const [c, x] = art.canvas(512, 768)
  const g = x.createLinearGradient(0, 0, 512, 768)
  g.addColorStop(0, '#e2c24a')
  g.addColorStop(0.5, '#a88a33')
  g.addColorStop(1, '#4a3a1c')
  x.fillStyle = g
  x.fillRect(0, 0, 512, 768)
  x.save()
  x.translate(300, 150)
  x.rotate(-0.75)
  x.shadowColor = '#fff3a8'
  x.shadowBlur = 50
  x.fillStyle = '#fffbd6'
  x.fillRect(-190, -13, 380, 26)
  x.restore()
  x.fillStyle = 'rgba(28,24,26,.88)'
  ;[[250, 330, 90, 210], [345, 300, 100, 270], [420, 350, 80, 200]].forEach(([a, b, w, h]) => {
    x.beginPath()
    x.moveTo(a - 9, b)
    x.lineTo(a + 9, b)
    x.quadraticCurveTo(a + w * 0.5, b + 22, a + w * 0.52, b + h)
    x.quadraticCurveTo(a, b + h + 14, a - w * 0.5, b + h - 8)
    x.quadraticCurveTo(a - w * 0.46, b + 26, a - 9, b)
    x.fill()
    x.strokeStyle = 'rgba(210,170,70,.25)'
    x.lineWidth = 3
    for (let i = -1; i < 2; i++) {
      x.beginPath()
      x.moveTo(a + i * 6, b + 40)
      x.lineTo(a + i * w * 0.24, b + h - 6)
      x.stroke()
    }
  })
  x.fillStyle = 'rgba(48,28,18,.8)'
  x.fillRect(0, 610, 512, 158)
  x.fillStyle = 'rgba(255,255,255,.10)'
  x.beginPath()
  x.moveTo(60, 0)
  x.lineTo(190, 0)
  x.lineTo(20, 768)
  x.lineTo(-90, 768)
  x.fill()
  return c
}

// the three schools, as the spines of three books
function spine(title, line, bg, fg, w = 1024, h = 230) {
  const [c, x] = art.canvas(w, h)
  x.fillStyle = bg
  x.fillRect(0, 0, w, h)
  x.fillStyle = fg
  x.fillRect(34, 0, 8, h)
  x.fillRect(w - 42, 0, 8, h)
  x.textBaseline = 'middle'
  let size = 100
  do x.font = `800 ${size}px "Inter Variable"`
  while (x.measureText(title).width > w - 140 && size-- > 40)
  x.fillText(title, 72, h * 0.36)
  x.font = '600 54px "Inter Variable"'
  x.fillText(line, 74, h * 0.76)
  return c
}

function greenPicture() {
  const [c, x] = art.canvas(256, 256)
  x.fillStyle = '#1d6b4a'
  x.fillRect(0, 0, 256, 256)
  x.fillStyle = '#57b083'
  x.fillRect(16, 16, 224, 224)
  x.fillStyle = '#153a2c'
  x.fillRect(16, 170, 224, 70)
  x.fillStyle = '#e8efe2'
  x.beginPath()
  x.moveTo(50, 172)
  x.quadraticCurveTo(62, 134, 100, 130)
  x.quadraticCurveTo(130, 96, 172, 128)
  x.quadraticCurveTo(214, 136, 212, 172)
  x.fill()
  x.fillStyle = '#10241c'
  ;[88, 180].forEach(a => {
    x.beginPath()
    x.arc(a, 174, 18, 0, 7)
    x.fill()
  })
  return c
}

export function buildBedroom(scene) {
  const { add, flat, block, group, bar, tube, card } = kit(scene)
  const map = (c, rep) => art.texture(c, rep)
  const wood = timber('#4a2617', '#1e0d07', '#6d3b22')
  const oak = timber('#a4622c', '#6b3812', '#c98a4c')
  const wall = paint('#d5cab2', { kind: 'plaster', roughness: 0.9 })
  const metal = paint('#c0c1c2', { kind: 'metal', roughness: 0.34, metalness: 0.9 })
  const black = paint('#1a1a1d', { kind: 'pebble' })
  const H = CEIL - FLOOR
  const midY = (CEIL + FLOOR) / 2
  const shadeMap = map(softDot('0,0,0'))
  // soft shade where furniture meets the carpet
  const grounded = (w, d, x, z, a = 0.75) => {
    const m = flat(add(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadeMap, transparent: true, opacity: a, depthWrite: false }), x, FLOOR + 0.03, z))
    m.rotation.x = -Math.PI / 2
    return m
  }

  // ---------- shell ----------
  const { z: DZ, w: DW, h: DH } = DOOR
  card(RIGHT - LEFT, H, wall, FAR, midY, (LEFT + RIGHT) / 2, -Math.PI / 2)
  card(FAR - NEAR, H, wall, (FAR + NEAR) / 2, midY, RIGHT, Math.PI)
  const beside = (a, b) => card(b - a, H, wall, NEAR, midY, (a + b) / 2, Math.PI / 2)
  beside(-1.3, DZ - DW / 2)
  beside(DZ + DW / 2, RIGHT)
  card(DW, CEIL - FLOOR - DH, wall, NEAR, (CEIL + FLOOR + DH) / 2, DZ, Math.PI / 2)
  ;[-1, 1].forEach(s => block(0.3, DH + 0.3, 0.5, wood, NEAR + 0.05, FLOOR + DH / 2, DZ + s * (DW / 2 + 0.2)))
  block(0.3, 0.5, DW + 0.9, wood, NEAR + 0.05, FLOOR + DH + 0.2, DZ)
  const floor = flat(add(new THREE.PlaneGeometry(FAR - NEAR + 0.4, RIGHT - LEFT), paint('#59382a', { kind: 'carpet', roughness: 1 }), (FAR + NEAR) / 2, FLOOR, (LEFT + RIGHT) / 2))
  floor.rotation.x = -Math.PI / 2
  const ceil = flat(add(new THREE.PlaneGeometry(FAR - NEAR, RIGHT - LEFT), paint('#cfc6ab', { kind: 'plaster', roughness: 0.9 }), (FAR + NEAR) / 2, CEIL, (LEFT + RIGHT) / 2))
  ceil.rotation.x = Math.PI / 2
  block(FAR - NEAR, 2, 2.4, wall, (FAR + NEAR) / 2, CEIL - 1, 1.7)
  const skirt = paint('#b5aa8e')
  block(0.16, 0.8, 7, skirt, FAR - 0.08, FLOOR + 0.4, 10)
  block(FAR - NEAR, 0.8, 0.16, skirt, (FAR + NEAR) / 2, FLOOR + 0.4, RIGHT - 0.08)

  // ---------- desk front: one drawer with a curved handle, a door below it ----------
  const front = timber('#3a1d11', '#1a0b05', '#5a3019')
  // the resume is kept in here; the group slides out towards you
  const drawer = group(3.85, -1.75, 2.92)
  block(3, 1.75, 0.12, front, 0, 0, 0, 0.04, drawer)
  const inside = timber('#a9794a', '#7a4f2a', '#c89a66')
  block(2.7, 0.08, 2.6, inside, 0, -0.66, -1.36, 0, drawer)
  ;[-1.31, 1.31].forEach(x => block(0.08, 1.2, 2.6, inside, x, -0.1, -1.36, 0, drawer))
  block(2.7, 1.2, 0.08, inside, 0, -0.1, -2.62, 0, drawer)
  block(3, 2.35, 0.12, front, 3.85, -3.95, 2.92, 0.04)
  block(0.12, 4.9, 5.7, front, 2.4, -2.72, 0, 0.02) // the cabinet's side
  const pale0 = paint('#d8c3a4')
  tube([V(-0.5, -0.15, 0.05), V(-0.45, -0.25, 0.28), V(0, -0.37, 0.34), V(0.45, -0.25, 0.28), V(0.5, -0.15, 0.05)], 0.055, pale0, drawer)
  tube([V(2.6, -3.2, 2.97), V(2.6, -3.3, 3.2), V(2.6, -3.75, 3.24), V(2.6, -4.2, 3.2), V(2.6, -4.3, 2.97)], 0.055, pale0)
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 18), metal, 0, 0.5, 0.08, drawer).rotation.x = Math.PI / 2

  // ---------- bed ----------
  const BX = 7.2
  const TOP = -1.7
  grounded(18, 10, 14, 1)
  block(14.4, 0.95, 0.3, wood, 14.4, FLOOR + 1.9, 3.35, 0.05)
  block(0.3, 1.8, 6.2, wood, BX, FLOOR + 1.6, 0.2, 0.05)
  ;[BX + 0.1, 20.9].forEach(x => block(0.5, 1.6, 0.5, wood, x, FLOOR + 0.8, 3.2))
  const board = group(21.75, 0, 0.3)
  block(0.4, 7.4, 6.6, wood, 0, -1.6, 0, 0.08, board)
  block(0.5, 0.35, 6.8, wood, 0, 2.15, 0, 0.08, board)
  block(0.1, 1.9, 5.5, paint('#38190e'), -0.2, 0.7, 0, 0.04, board)
  const cloth = paint('#ffffff', { kind: 'weave', map: map(floral(), [1, 1]) })
  const sheetGeo = surface(60, 34, (u, v) => {
    const x = lerp(BX + 0.05, 21.5, u)
    const s = v * 8
    const wrinkle = Math.sin(x * 1.7 + s * 2.3) * 0.05 + Math.sin(x * 0.8 - s * 3.1) * 0.06 + Math.sin(x * 4.3 + s) * 0.025
    if (s < 6) return [x, TOP + wrinkle, 3.1 - s]
    return [x, TOP + wrinkle, -2.9]
  })
  add(sheetGeo, cloth)
  const side = add(surface(60, 8, (u, v) => {
    const x = lerp(BX + 0.05, 21.5, u)
    return [x, lerp(FLOOR + 2.3 + Math.sin(x * 1.3) * 0.15, TOP + Math.sin(x * 1.7 + 0) * 0.05, v), 3.28 + Math.sin(x * 3.1) * 0.09 * (1 - v) - v * v * 0.18]
  }), cloth)
  side.castShadow = false
  // pillow propped against the wall at the desk end
  const pillow = group(9.2, TOP + 1.35, -1.75)
  pillow.rotation.set(0.95, 0.12, 0.2)
  const puffed = s => surface(26, 26, (u, v) => {
    const a = u * 2 - 1
    const b = v * 2 - 1
    const h = Math.pow(Math.max(0, (1 - a ** 4) * (1 - b ** 4)), 0.55)
    return [a * 2.1 * (1 - 0.07 * b * b), s * h * (0.62 + Math.sin(a * 7 + b * 4) * 0.04), -b * 1.45 * s * (1 - 0.09 * a * a)]
  })
  ;[1, -1].forEach(s => add(puffed(s), cloth, 0, 0, 0, pillow))
  // the duvet, bunched up at the headboard and all of it on the bed
  const mint = paint('#86bccb', { kind: 'fleece', side: THREE.DoubleSide })
  const duvet = add(surface(200, 180, (u, v) => {
    const a = u * 2 - 1
    const e = v * 2 - 1
    const rim = Math.pow(Math.max(0, (1 - a ** 6) * (1 - e ** 6)), 0.45)
    const mess = Math.sin(u * 9 + v * 8) * 0.17 + Math.sin(u * 17 - v * 15) * 0.1 + Math.sin(u * 5 + v * 21) * 0.13 + Math.abs(Math.sin(u * 11 + Math.sin(v * 7) * 2)) * 0.26
    const edge = Math.sin(v * 7) * 0.45 * (1 - u) + Math.sin(u * 8) * 0.12
    return [lerp(15 + edge, 21.2, u), TOP + 0.03 + rim * (0.62 + mess), lerp(-2.6, 2.75 + Math.sin(u * 6) * 0.14, v)]
  }), mint)

  // ---------- shirts ----------
  const hangShirt = (c, w, x, y, z, ry) => {
    const m = add(surface(12, 1, (u, v) => [(u - 0.5) * w, (v - 0.5) * w * 1.25, 0.12 + Math.sin(u * Math.PI) * 0.22]), paint('#ffffff', { kind: 'weave', map: map(c), alphaToCoverage: true, alphaTest: 0.5, side: THREE.DoubleSide }), x, y, z)
    m.rotation.y = ry
    return m
  }
  const jersey = hangShirt(tigers(), 5, 9.6, 3.1, LEFT + 0.02, 0)
  const jersey2 = hangShirt(buttoned(), 4.7, FAR - 0.02, 6.1, 0.4, -Math.PI / 2)

  // ---------- window, curtain and radiator ----------
  card(6, 12.5, paint('#0d1013'), FAR - 0.03, 3.2, 6.1, -Math.PI / 2)
  block(0.25, 12.6, 0.3, paint('#6d4a34'), FAR - 0.1, 3.2, 9.15)
  bar(V(FAR - 0.7, 9.9, 2.6), V(FAR - 0.7, 9.9, 10.4), 0.09, metal)
  add(new THREE.SphereGeometry(0.17, 12, 8), metal, FAR - 0.7, 9.9, 10.45)
  block(0.7, 0.25, 0.18, metal, FAR - 0.35, 9.9, 9.8)
  const folds = 5.5
  const curtain = add(surface(260, 40, (u, v) => {
    const flare = 1 + (1 - v) * 0.12
    const a = u * Math.PI * 2 * folds
    return [-0.75 + Math.sin(a) * (0.3 + (1 - v) * 0.12) + Math.sin(a * 0.5 + v * 3) * 0.07, (v - 1) * 11.2, (u - 0.42) * 5.2 * flare + Math.cos(a * 2) * 0.03]
  }), paint('#8b9aaa', { kind: 'weave', side: THREE.DoubleSide }), FAR, 10.3, 5.4)
  for (let i = 0; i < 8; i++) {
    const r = add(new THREE.TorusGeometry(0.24, 0.055, 8, 20), metal, FAR - 0.72, 9.9, 3.6 + i * 0.64)
    r.rotation.y = 0.5 * (i % 2 ? 1 : -1)
  }
  const cream = paint('#d9d2b8')
  block(0.5, 3.4, 4.6, cream, FAR - 0.5, FLOOR + 2.3, 6, 0.08)
  for (let i = 0; i < 17; i++) block(0.12, 3.1, 0.14, paint('#efe9d2'), FAR - 0.8, FLOOR + 2.3, 3.95 + i * 0.257, 0.04)

  // ---------- dresser, mirror, bits and pieces ----------
  const DT = 0.35
  grounded(6, 9, 20, 13.2)
  const dresser = group(20.3, 0, 13.2)
  block(3.1, DT - FLOOR - 0.35, 5.3, oak, 0, (DT + FLOOR) / 2, 0, 0.05, dresser)
  block(3.4, 0.24, 5.6, oak, 0, DT - 0.12, 0, 0.05, dresser)
  ;[-1.2, -2.9, -4.3].forEach((y, i) => {
    block(0.08, [1.5, 1.5, 1][i], 4.9, timber('#a87644', '#7a4a22', '#c9995f'), -1.56, y + 0.35, 0, 0.03, dresser)
    add(new THREE.SphereGeometry(0.13, 12, 8), metal, -1.68, y + 0.4, 0, dresser)
  })
  const mirror = group(21.3, DT, 12)
  mirror.rotation.z = -0.1
  const glassMat = surf('#000000', { planar: 0.4, rim: 0, bump: 0, roughness: 0.1, emissive: '#ffffff', emissiveMap: map(reflection()) })
  glassMat.defines.MIRROR = 1
  card(2.7, 4.3, glassMat, -0.08, 2.35, 0, -Math.PI / 2, mirror)
  const pale = paint('#e4dcc6')
  ;[-1.42, 1.42].forEach(z => block(0.22, 4.7, 0.2, pale, 0, 2.35, z, 0.04, mirror))
  ;[0.1, 4.6].forEach(y => block(0.22, 0.2, 3, pale, 0, y, 0, 0.04, mirror))
  const jar = (x, z, r, h, color, lid) => {
    add(new THREE.CylinderGeometry(r, r, h, 18), paint(color), x, DT + h / 2, z)
    add(new THREE.CylinderGeometry(r * 0.85, r * 0.85, 0.16, 18), paint(lid), x, DT + h + 0.08, z)
  }
  jar(19.5, 10.95, 0.17, 0.55, '#22262b', '#9a9da0')
  jar(19.25, 11.4, 0.15, 0.42, '#c8d3d6', '#2b2b2e')
  jar(19.6, 12.9, 0.14, 0.4, '#1f1f22', '#c9a95a')
  const ball = add(new THREE.SphereGeometry(0.27, 20, 14), paint('#b8322b'), 19.3, DT + 0.27, 12.2)
  // the books: his schools, newest on top
  const books = group(19.95, DT, 14.55)
  ;[
    ['BEACONHOUSE', "O-Levels: 4 A*'s, 3 A's", '#7b2230', '#f3e3c3', 2.3, 0.03],
    ['HIGHBROW', "A-Levels: 2 A's, 1 B", '#20445c', '#f1e7cf', 2.2, -0.05],
    ['GIKI', 'BS Artificial Intelligence', '#0f5a43', '#ffd873', 2.12, 0.06]
  ].forEach(([t, l, bg, fg, w, r], i) => {
    const b = group(0, 0.27 + i * 0.53, 0, books)
    b.rotation.y = r
    block(1.7, 0.51, w, paint(bg), 0, 0, 0, 0.03, b)
    block(1.6, 0.4, w - 0.06, paint('#e6dcc4', { kind: 'paper' }), 0.08, 0, 0.05, 0, b)
    card(w - 0.02, 0.49, paint('#ffffff', { map: map(spine(t, l, bg, fg)) }), -0.857, 0, 0, -Math.PI / 2, b)
  })
  card(1.25, 1.25, paint('#ffffff', { map: map(greenPicture()) }), FAR - 0.05, 6.8, 14.4, -Math.PI / 2)
  const rose = add(new THREE.CylinderGeometry(0.34, 0.38, 0.12, 24), paint('#efece0'), FAR - 0.06, 7, 11)
  rose.rotation.z = Math.PI / 2
  block(0.12, 0.8, 0.8, paint('#efece0'), FAR - 0.06, FLOOR + 1.9, 10.1, 0.04)
  tube([V(FAR - 0.15, FLOOR + 1.8, 10.1), V(FAR - 0.7, FLOOR + 1.1, 9.8), V(FAR - 0.8, FLOOR + 0.1, 9), V(FAR - 1.5, FLOOR + 0.08, 7.6)], 0.05, paint('#b9736a'))

  // ---------- second tube light, coats on hooks ----------
  const lamp = group(14, 7.6, RIGHT - 0.3)
  lamp.rotation.z = -0.03
  block(9.4, 0.5, 0.3, paint('#dcd6c0'), 0, 0.28, 0.1, 0.04, lamp)
  const glowMat = new THREE.MeshBasicMaterial({ color: '#fff3a0', toneMapped: false })
  const lit = flat(add(new THREE.CylinderGeometry(0.21, 0.21, 9, 12), glowMat, 0, -0.08, -0.12, lamp))
  lit.rotation.z = Math.PI / 2
  const halo = flat(add(new THREE.PlaneGeometry(15, 6), new THREE.MeshBasicMaterial({ map: map(softDot('255,205,40')), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }), 0, -0.3, -0.45, lamp))
  halo.rotation.y = Math.PI
  halo.receiveShadow = false
  const coats = group(0, 0, 0)
  block(8, 0.5, 0.14, wood, 13.2, 5.9, RIGHT - 0.08, 0.03, coats)
  for (let i = 0; i < 6; i++) tube([V(10 + i * 1.3, 5.9, RIGHT - 0.15), V(10 + i * 1.3, 5.6, RIGHT - 0.5), V(10 + i * 1.3, 5.95, RIGHT - 0.7)], 0.05, metal, coats, 8)
  const coat = (x, w, h, d, color, seed) => {
    const r = art.rng(seed)
    const [a, b, c] = [r() * 6, r() * 6, 5 + r() * 4]
    const m = add(surface(110, 60, (u, v) => {
      const t = 1 - v // from the hook down
      const g = u * Math.PI
      const wide = w * (0.18 + 0.82 * Math.pow(Math.min(1, t * 3.4), 0.6)) * (1 + 0.08 * Math.sin(t * 5 + a))
      const fold = 1 + Math.sin(g * c + a) * 0.13 * t + Math.sin(g * 13 + b + t * 3) * 0.05
      return [-Math.cos(g) * wide * 0.5 + Math.sin(t * 3 + b) * 0.12, -t * h - Math.abs(Math.cos(g)) * 0.35 * Math.min(1, t * 3), -Math.sin(g) * d * fold * (0.35 + 0.65 * Math.min(1, t * 2.5))]
    }), paint(color, { kind: 'weave', thin: 0.1, side: THREE.DoubleSide }), x, 6.1, RIGHT - 0.12, coats)
    return m
  }
  coat(10.6, 2.6, 7.6, 1.5, '#1d1e24', 5)
  coat(12.9, 2.3, 6.2, 1.3, '#5a4a3b', 8)
  coat(14.6, 2.2, 5.4, 1.2, '#20242c', 9)
  const cap = add(new THREE.SphereGeometry(0.62, 18, 12, 0, 6.3, 0, 1.7), paint('#2b2f38', { kind: 'weave', thin: 0 }), 16.4, 5.4, RIGHT - 0.7, coats)
  cap.rotation.x = -1.1

  // ---------- suitcase with a jumper on it ----------
  grounded(6, 5, 16.6, 15)
  const caseMat = paint('#25262c', { kind: 'pebble' })
  const bag = group(16.6, FLOOR, 15.2)
  bag.rotation.y = 0.1
  block(3.4, 5, 2, caseMat, 0, 2.8, 0, 0.35, bag)
  for (let i = 0; i < 6; i++) block(0.12, 4.3, 0.08, paint('#383a42'), -1.3 + i * 0.52, 2.8, -1.02, 0.03, bag)
  ;[-1.2, 1.2].forEach(x => add(new THREE.SphereGeometry(0.22, 10, 8), black, x, 0.2, -0.6, bag))
  const jumper = add(surface(40, 30, (u, v) => {
    const a = u * 2 - 1
    const b = v * 2 - 1
    const e = Math.max(Math.abs(a), Math.abs(b))
    return [a * 2.05, 5.55 + 0.45 * (1 - e ** 3) + Math.sin(a * 6 + b * 3) * 0.12 - Math.max(0, e - 0.75) * 5, -b * 1.4 + Math.sin(a * 5) * 0.1]
  }), paint('#4b3a2e', { kind: 'fleece', thin: 0.1, side: THREE.DoubleSide }), 0, 0, 0, bag)

  // ---------- ceiling fan ----------
  const fan = group(8.4, CEIL, 7.6)
  const enamel = paint('#f4f1e4', { emissive: '#4a3d1a' })
  bar(V(0, 0, 0), V(0, -1.6, 0), 0.12, enamel, fan)
  add(new THREE.CylinderGeometry(0.42, 0.3, 0.5, 20), enamel, 0, -0.25, 0, fan)
  const rotor = group(0, -1.95, 0, fan)
  const hub = add(new THREE.SphereGeometry(0.85, 28, 16), enamel, 0, 0, 0, rotor)
  hub.scale.y = 0.55
  add(new THREE.SphereGeometry(0.16, 12, 8), paint('#77756c'), 0, -0.46, 0, rotor)
  const blade = new THREE.Shape()
  blade.moveTo(0.8, -0.35)
  blade.lineTo(4.6, -0.68)
  blade.quadraticCurveTo(5.15, -0.6, 5.15, 0)
  blade.quadraticCurveTo(5.15, 0.6, 4.6, 0.68)
  blade.lineTo(0.8, 0.35)
  const bladeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2 + 0.16)
  for (let i = 0; i < 3; i++) add(bladeGeo, enamel, 0, -0.05, 0, rotor).rotation.y = (i * Math.PI * 2) / 3

  // ---------- desk chair, pushed back towards the bed ----------
  const chair = group(12.6, FLOOR, 7.6)
  chair.scale.setScalar(0.9)
  chair.rotation.y = -2.5
  grounded(5.4, 5.4, 12.6, 7.6, 0.6)
  const shell = paint('#e4e4e2')
  const mesh = paint('#26282c', { kind: 'weave', thin: 0 })
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    bar(V(0, 0.75, 0), V(Math.cos(a) * 1.9, 0.42, Math.sin(a) * 1.9), 0.12, black, chair)
    add(new THREE.SphereGeometry(0.22, 12, 8), black, Math.cos(a) * 1.9, 0.22, Math.sin(a) * 1.9, chair)
  }
  const seat = group(0, 0, 0, chair)
  bar(V(0, 0.7, 0), V(0, 2.8, 0), 0.17, metal, seat)
  block(3.2, 0.42, 3.1, mesh, 0, 3, 0, 0.18, seat)
  const back = group(0, 3.2, -1.5, seat)
  back.rotation.x = -0.13
  const bend = (u, v) => [(u - 0.5) * 3 * (1 - 0.12 * (v - 0.4) ** 2), 0.8 + v * 3.8, Math.cos((u - 0.5) * 2.6) * -0.45 + Math.sin(v * 3) * 0.16]
  add(surface(18, 14, bend), paint('#303338', { kind: 'weave', thin: 0.1, side: THREE.DoubleSide }), 0, 0, 0, back)
  tube(Array.from({ length: 25 }, (_, i) => {
    const q = (i / 24) * 4
    const [u, v] = q < 1 ? [q, 0] : q < 2 ? [1, q - 1] : q < 3 ? [3 - q, 1] : [0, 4 - q]
    return V(...bend(u, v))
  }), 0.14, shell, back, 90)
  tube([V(0, 0.9, -0.5), V(0, 0, -0.35), V(0, -0.4, 0.5), V(0, -0.35, 1.4)], 0.2, shell, back)
  ;[-1, 1].forEach(s => {
    tube([V(s * 1.5, 3, 0.5), V(s * 1.95, 3.4, 0.4), V(s * 1.95, 4.6, 0.1)], 0.13, shell, seat)
    block(0.45, 0.16, 1.7, mesh, s * 1.95, 4.7, 0, 0.07, seat)
  })

  // ---------- things on the floor ----------
  const slides = group(1.6, FLOOR + 0.1, 6.2)
  ;[[0, 0, 0.3], [1.3, 0.5, -0.2]].forEach(([x, z, r]) => {
    const s = group(x, 0, z, slides)
    s.rotation.y = r
    block(1.95, 0.18, 0.78, black, 0, 0, 0, 0.09, s)
    for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.38, 0.09, 8, 16, Math.PI), i === 1 ? enamel : black, 0.2 + i * 0.2, 0.04, 0, s).rotation.y = Math.PI / 2
  })
  const strip = group(4.6, FLOOR + 0.14, 9.6)
  strip.rotation.y = 0.12
  block(2.1, 0.26, 0.55, paint('#c93a30'), 0, 0, 0, 0.06, strip)
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 14), black, -0.75 + i * 0.45, 0.14, 0, strip)
  tube([V(1, 0, 0), V(2, -0.05, -0.6), V(2.6, -0.05, 0.3), V(4.4, -0.05, 0.1), V(7, -0.05, -1.8)], 0.05, black, strip)

  // ---------- light from the second tube ----------
  const glow = [[11.5, 5.2, 13.6, 62], [17.5, 7.4, 9, 40]].map(([x, y, z, i]) => {
    const l = new THREE.PointLight(TUBE, i, 0, 1.6)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  })
  const key = new THREE.SpotLight(TUBE, 420, 44, 1.15, 0.9, 1.5)
  key.position.set(13, 8.8, 16.2)
  key.target.position.set(12.5, -5, 2)
  key.castShadow = true
  key.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048)
  key.shadow.radius = 9
  key.shadow.bias = -0.001
  key.shadow.normalBias = 0.05
  key.shadow.camera.near = 1.5
  key.shadow.camera.far = 36
  key.shadow.autoUpdate = false
  key.shadow.needsUpdate = true
  scene.add(key, key.target)

  // the doorway once you are in: dark, so nothing outside has to be drawn
  const shut = card(DW, DH, new THREE.MeshBasicMaterial({ color: '#1a1c22' }), NEAR - 0.2, FLOOR + DH / 2, DZ, Math.PI / 2)

  let speed = 1
  let turn = 0
  // a real mirror when you stand in front of it, the painted one from across the room
  mirror.updateWorldMatrix(true, true)
  const facing = V(-1, 0, 0).applyQuaternion(mirror.getWorldQuaternion(new THREE.Quaternion()))
  const reflect = { plane: new THREE.Plane().setFromNormalAndCoplanarPoint(facing, mirror.localToWorld(V(-0.08, 2, 0))), scene, hide: mirror, mat: glassMat }
  // turning things are drawn apart, see render.js
  rotor.traverse(o => { o.layers.set(SPIN); o.castShadow = o.receiveShadow = false })
  rotor.userData.reach = new THREE.Box3().setFromObject(rotor).getBoundingSphere(new THREE.Sphere()).radius
  return {
    rotor, reflect, lamps: [{ light: key, move: (p, a, b) => { p.x += a * 7; p.y += b * 0.3 } }],
    pull: v => (drawer.position.z = 2.92 + v * 2.1),
    drawer, fan, chair: seat, curtain, jersey, jersey2, pillow, duvet, books, mirror, ball, dresser, lamp, shut,
    // the fan never stops; a click gives it a push
    push: () => (speed = 6),
    live(dt) {
      speed += (1 - speed) * Math.min(1, dt * 0.7)
      turn += dt * speed * 1.5
      rotor.rotation.y = turn
    },
    level(v) {
      glow[0].intensity = 62 * v
      glow[1].intensity = 40 * v
      key.intensity = 420 * v
      glowMat.color.set('#fff3a0').multiplyScalar(0.15 + 0.85 * v)
      halo.material.opacity = 0.85 * v
    },
    shadowsDirty: () => (key.shadow.needsUpdate = true)
  }
}
