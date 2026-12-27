// The triangular staircase and the plain white corridor outside room 105.
// Shares the room's coordinates (about 7 units to a metre) but is its own scene, so its
// cool light never reaches the yellow room.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as art from './art.js'
import { V, kit, paint, surface, softDot } from './kit.js'

export const FLOOR = -5.2
export const DOOR = { x: -6, z: 7.5, w: 6.2, h: 14.2 }
const CEIL = 13
const STOREY = 20.4
const SIDE = 14 // inner edge of one flight
const WIDE = 7 // width of a flight
const STEPS = 8
const RISE = STOREY / 3
const RAIL = 5.6
export const WELL = V(-20.5 - SIDE / Math.sqrt(3), 0, DOOR.z)

function terrazzo(base, seed) {
  const [c, x] = art.canvas(512, 512)
  const r = art.rng(seed)
  x.fillStyle = base
  x.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 60; i++) {
    x.fillStyle = `rgba(${r() > 0.5 ? '255,250,235' : '96,88,74'},${0.01 + r() * 0.015})`
    x.beginPath()
    x.ellipse(r() * 512, r() * 512, 20 + r() * 90, 10 + r() * 40, r() * 3, 0, 7)
    x.fill()
  }
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = ['#8c8474', '#f4efe2', '#6c675d', '#b7a789'][Math.floor(r() * 4)]
    x.globalAlpha = 0.15 + r() * 0.3
    x.fillRect(r() * 512, r() * 512, 1 + r() * 2.5, 1 + r() * 2.5)
  }
  x.globalAlpha = 1
  return c
}

function plaster() {
  const [c, x] = art.canvas(1024, 512)
  const r = art.rng(71)
  x.fillStyle = '#eceef4'
  x.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 240; i++) {
    x.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '150,155,175'},${0.008 + r() * 0.014})`
    x.beginPath()
    x.ellipse(r() * 1024, r() * 512, 20 + r() * 110, 10 + r() * 50, r() * 3, 0, 7)
    x.fill()
  }
  x.strokeStyle = 'rgba(90,92,110,.35)'
  for (let i = 0; i < 16; i++) {
    x.lineWidth = 0.6 + r()
    const a = r() * 1024
    const b = 250 + r() * 250
    x.beginPath()
    x.moveTo(a, b)
    x.lineTo(a + (r() - 0.5) * 34, b + (r() - 0.5) * 22)
    x.stroke()
  }
  return c
}

// orange veneer with his title in red marker, as on the real door
function doorFace() {
  const [c, x] = art.canvas(640, 1466)
  x.save()
  x.translate(640, 0)
  x.rotate(Math.PI / 2)
  x.drawImage(art.wood({ base: '#b9743a', dark: '#7f4518', light: '#d99a58', seed: 23, w: 1466, h: 640, lines: 420 }), 0, 0)
  x.restore()
  x.save()
  x.strokeStyle = x.fillStyle = '#a3261a'
  x.translate(96, 420)
  x.rotate(-0.09)
  const put = (big, rest, at) => {
    x.font = '96px "Gochi Hand"'
    x.fillText(big, at, 0)
    const w = x.measureText(big).width
    x.font = '70px "Gochi Hand"'
    x.fillText(rest, at + w + 2, 0)
  }
  put('C', 'HESS', 0)
  put('M', 'ASTER', 232)
  x.restore()
  x.fillStyle = '#e9e4da'
  x.fillRect(170, 150, 34, 50)
  x.fillStyle = '#d8512c'
  x.fillRect(140, 154, 30, 46)
  const r = art.rng(4)
  x.fillStyle = 'rgba(250,235,215,.6)'
  for (let i = 0; i < 12; i++) x.fillRect(60 + r() * 520, 300 + r() * 1100, 2 + r() * 2, 3 + r() * 12)
  return c
}

function pencil(text) {
  const [c, x] = art.canvas(256, 128)
  x.fillStyle = '#3b3f4c'
  x.font = '96px "Gochi Hand"'
  x.textAlign = 'center'
  x.letterSpacing = '10px'
  x.fillText(text, 128, 96)
  return c
}

export function buildHall() {
  const scene = new THREE.Scene()
  const { add, flat, block, group, bar, tube, card } = kit(scene)

  // ---------- light: bare white tubes ----------
  scene.add(new THREE.HemisphereLight('#dfe6ff', '#85858f', 1.25))
  const down = new THREE.SpotLight('#fff6e4', 2100, 90, 0.75, 0.6, 1.5)
  down.position.set(WELL.x + 5, 27, WELL.z + 6)
  down.target.position.set(WELL.x - 1, -20, WELL.z - 1)
  down.castShadow = true
  down.shadow.mapSize.set(2048, 2048)
  down.shadow.bias = -0.0008
  down.shadow.normalBias = 0.05
  down.shadow.camera.near = 2
  down.shadow.camera.far = 80
  down.shadow.autoUpdate = false
  down.shadow.needsUpdate = true
  scene.add(down, down.target)
  const lamp = new THREE.PointLight('#dfe6ff', 95, 60, 1.5)
  lamp.position.set(-13.5, 11, 3)
  scene.add(lamp)
  const low = new THREE.PointLight('#fff1da', 70, 40, 1.5)
  low.position.set(WELL.x, -15, WELL.z)
  scene.add(low)

  const white = paint('#ffffff', { map: art.texture(plaster(), [1, 1]) })
  const stone = paint('#ffffff', { map: art.texture(terrazzo('#ddd6c2', 5), [1, 1]) })
  const grey = paint('#ffffff', { map: art.texture(terrazzo('#a7a5a3', 6), [6, 6]) })
  const iron = paint('#f3f1ea')
  const wood = paint('#ffffff', { map: art.texture(art.wood({ base: '#4a1f12', dark: '#210b06', light: '#743620', seed: 41 }), [1, 1]) })
  const panel = paint('#ffffff', { map: art.texture(art.wood({ base: '#54271a', dark: '#32130b', light: '#6f3a26', seed: 43 }), [1, 1]), side: THREE.DoubleSide })
  const strip = paint('#a9a79f')

  // ---------- one flight, then the same flight again and again round the triangle ----------
  const run = SIDE / STEPS
  const rise = RISE / STEPS
  const slope = Math.atan2(RISE, SIDE)
  const scaleUv = (g, k) => {
    const { uv } = g.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k)
    return g
  }
  const prof = new THREE.Shape()
  prof.moveTo(0, 0)
  for (let i = 0; i < STEPS; i++) {
    prof.lineTo(i * run, (i + 1) * rise)
    prof.lineTo((i + 1) * run, (i + 1) * rise)
  }
  prof.lineTo(SIDE, RISE - 1.1)
  prof.lineTo(0, -1.1)
  const stepsGeo = scaleUv(new THREE.ExtrudeGeometry(prof, { depth: WIDE, bevelEnabled: false }), 0.14)
  const nose = mergeGeometries(Array.from({ length: STEPS }, (_, i) => new THREE.BoxGeometry(0.16, 0.05, WIDE - 0.9).translate(i * run + 0.12, (i + 1) * rise + 0.015, WIDE / 2 + 0.2)))
  // white iron: a leaning rod, a curl at its foot and a paperclip loop near the rail
  const curve = pts => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 2), 0.065, 6)
  const motif = mergeGeometries([
    curve([V(0, 0, 0), V(0, RAIL * 0.5, 0), V(0, RAIL, 0)]),
    curve([V(1.05, 0, 0), V(0.86, RAIL * 0.35, 0), V(1.02, RAIL * 0.7, 0), V(0.8, RAIL + 0.3, 0)]),
    curve(Array.from({ length: 15 }, (_, i) => V(0.46 + Math.cos(2.9 - i * 0.4) * 0.44, 1.15 + Math.sin(2.9 - i * 0.4) * 0.72, 0))),
    curve(Array.from({ length: 13 }, (_, i) => V(0.3 + Math.cos(i * 0.5236) * 0.62, RAIL * 0.76 + Math.sin(i * 0.5236) * 0.3, 0)))
  ])
  const bars = mergeGeometries(Array.from({ length: STEPS }, (_, i) => motif.clone().translate(i * run + 0.35, (i + 1) * rise - 0.02, 0.3)))
  const railLen = Math.hypot(SIDE, RISE) + 0.3
  const railGeo = scaleUv(new THREE.BoxGeometry(railLen, 0.62, 0.42), 1).rotateZ(slope).translate(SIDE / 2, RISE / 2 + RAIL + rise * 0.6, 0.3)
  const dadoGeo = surface(1, 1, (u, v) => [u * SIDE, u * RISE + v * 5 + rise, WIDE - 0.06])
  const gripGeo = new THREE.CylinderGeometry(0.16, 0.16, railLen, 8).rotateZ(slope - Math.PI / 2).translate(SIDE / 2, RISE / 2 + 5, WIDE - 0.5)

  const R = SIDE / Math.sqrt(3)
  const corner = k => {
    const a = (-k * Math.PI * 2) / 3
    return V(WELL.x + Math.cos(a) * R, 0, WELL.z + Math.sin(a) * R)
  }
  const frame = k => {
    const a = corner(k)
    const d = corner(k + 1).sub(a).normalize()
    return { a, d, n: d.clone().cross(V(0, 1, 0)), ry: Math.atan2(-d.z, d.x) }
  }
  const stairs = group()
  const landGeo = k => {
    const { a, n } = frame(k)
    const m = frame(k + 2).n
    const out = n.clone().add(m).normalize()
    const s = new THREE.Shape()
    // drawn in x and -z, then laid flat
    const p = [a, a.clone().addScaledVector(m, WIDE), a.clone().addScaledVector(out, WIDE), a.clone().addScaledVector(n, WIDE)]
    p.forEach((q, i) => (i ? s.lineTo(q.x, -q.z) : s.moveTo(q.x, -q.z)))
    return scaleUv(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }), 0.14).rotateX(-Math.PI / 2).translate(0, -1, 0)
  }
  const lands = [0, 1, 2].map(landGeo)
  for (let k = -6; k < 5; k++) {
    const { a, ry } = frame(((k % 3) + 3) % 3)
    const f = group(a.x, FLOOR + k * RISE, a.z, stairs)
    f.rotation.y = ry
    add(stepsGeo, stone, 0, 0, 0, f)
    flat(add(nose, strip, 0, 0, 0, f))
    add(bars, iron, 0, 0, 0, f)
    add(railGeo, wood, 0, 0, 0, f)
    flat(add(dadoGeo, panel, 0, 0, 0, f))
    flat(add(gripGeo, wood, 0, 0, 0, f))
    add(lands[((k % 3) + 3) % 3], stone, 0, FLOOR + k * RISE, 0, stairs)
  }

  // walls round the outside, floor to roof, open where the corridor meets the landing
  const wallAt = (p, q, y0, y1, mat = white) => {
    const len = p.distanceTo(q)
    const g = surface(1, 1, (u, v) => [p.x + (q.x - p.x) * u, y0 + (y1 - y0) * v, p.z + (q.z - p.z) * u])
    const { uv } = g.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * len) / 36, (y0 + uv.getY(i) * (y1 - y0)) / 18)
    return flat(add(g, mat, 0, 0, 0))
  }
  const both = white.clone()
  both.side = THREE.DoubleSide
  const LOW = FLOOR - 2.3 * STOREY
  const TOP = FLOOR + 1.75 * STOREY
  for (let k = 0; k < 3; k++) {
    const { a, n } = frame(k)
    const b = corner(k + 1)
    wallAt(a.clone().addScaledVector(n, WIDE), b.clone().addScaledVector(n, WIDE), LOW, TOP, both)
    const m = frame(k + 2).n
    const out = a.clone().addScaledVector(n.clone().add(m).normalize(), WIDE)
    for (const v of [m, n]) {
      const e = a.clone().addScaledVector(v, WIDE)
      if (k) wallAt(e, out, LOW, TOP, both)
      else {
        wallAt(e, out, LOW, FLOOR - 1, both)
        wallAt(e, out, CEIL, TOP, both)
      }
    }
  }
  const lid = flat(add(new THREE.PlaneGeometry(50, 50), paint('#e8e9ee', { side: THREE.DoubleSide }), WELL.x, TOP, WELL.z))
  lid.rotation.x = Math.PI / 2
  const base = flat(add(new THREE.PlaneGeometry(50, 50), grey, WELL.x, LOW + 4, WELL.z))
  base.rotation.x = -Math.PI / 2

  // ---------- corridor ----------
  const NEAR = -17 // stair side
  const FAR = DOOR.x // door side
  const mid = (NEAR + FAR) / 2
  const long = 70
  const cor = flat(add(new THREE.PlaneGeometry(FAR - NEAR + 0.6, long), grey, mid, FLOOR + 0.01, DOOR.z))
  cor.rotation.x = -Math.PI / 2
  const roof = flat(add(new THREE.PlaneGeometry(FAR - NEAR + 5, long), paint('#e6e8ef'), mid - 2, CEIL, DOOR.z))
  roof.rotation.x = Math.PI / 2
  const mouth = (WIDE * Math.sqrt(3)) / 2
  ;[-1, 1].forEach(s => wallAt(V(NEAR, 0, DOOR.z + s * mouth), V(NEAR, 0, DOOR.z + s * 35), FLOOR, CEIL, both))
  const { z: DZ, w: DW, h: DH } = DOOR
  wallAt(V(FAR, 0, DZ - 35), V(FAR, 0, DZ - DW / 2), FLOOR, CEIL, both)
  wallAt(V(FAR, 0, DZ + DW / 2), V(FAR, 0, DZ + 35), FLOOR, CEIL, both)
  wallAt(V(FAR, 0, DZ - DW / 2), V(FAR, 0, DZ + DW / 2), FLOOR + DH, CEIL, both)
  const skirt = paint('#8d8f99')
  ;[-1, 1].forEach(s => block(0.14, 0.75, 35 - DW / 2 - 0.5, skirt, FAR - 0.06, FLOOR + 0.38, DZ + s * (DW / 2 + 0.5 + (35 - DW / 2 - 0.5) / 2)))

  const casing = (z, parent = scene) => {
    ;[-1, 1].forEach(s => {
      block(0.75, DH + 0.5, 0.55, wood, FAR + 0.02, FLOOR + DH / 2 + 0.2, z + s * (DW / 2 + 0.12), 0.05, parent)
      block(0.4, DH, 0.2, wood, FAR + 0.06, FLOOR + DH / 2, z + s * (DW / 2 - 0.1), 0, parent)
    })
    block(0.75, 0.6, DW + 0.8, wood, FAR + 0.02, FLOOR + DH + 0.2, z, 0.05, parent)
  }
  casing(DZ)
  const veneer = paint('#ffffff', { map: art.texture(doorFace()) })
  const edge = paint('#6b3417')
  const metal = paint('#4b4744')
  // hinged on the right, and it opens into the room
  const door = group(FAR + 0.1, FLOOR, DZ + DW / 2 - 0.1)
  block(0.24, DH - 0.2, DW - 0.24, edge, 0, DH / 2, -DW / 2 + 0.1, 0, door)
  card(DW - 0.26, DH - 0.22, veneer, -0.125, DH / 2, -DW / 2 + 0.1, -Math.PI / 2, door)
  block(0.08, 1.5, 0.42, metal, -0.15, 6.5, -DW + 0.62, 0.03, door)
  bar(V(-0.42, 6.8, -DW + 0.62), V(-0.42, 6.75, -DW + 1.65), 0.09, metal, door)
  bar(V(-0.1, 6.8, -DW + 0.62), V(-0.42, 6.8, -DW + 0.62), 0.09, metal, door)

  const label = (text, z) => {
    const m = card(2.2, 1.1, new THREE.MeshBasicMaterial({ map: art.texture(pencil(text)), transparent: true, opacity: 0.8 }), FAR - 0.02, FLOOR + DH + 1.8, z, -Math.PI / 2)
    m.rotation.x = 0
    return m
  }
  const number = label('105', DZ)
  // the neighbours, shut
  const plain = paint('#a8683a', { map: art.texture(art.wood({ base: '#e0a878', dark: '#a5683a', light: '#ffd9b0', seed: 3 })) })
  ;[['104', DZ - 17], ['106', DZ + 17]].forEach(([n, z]) => {
    casing(z)
    block(0.2, DH, DW - 0.2, plain, FAR - 0.02, FLOOR + DH / 2, z)
    label(n, z)
  })

  // switches, scuffed trainers and the pink tub from the photo
  const plate = paint('#f7f6f1')
  const sw = group(FAR - 0.06, FLOOR + 7.3, DZ - 6)
  ;[-0.72, 0, 0.72].forEach((z, i) => {
    block(0.1, 0.72, 0.7, plate, 0, 0, z, 0.03, sw)
    for (let n = 0; n < [2, 3, 1][i]; n++) block(0.08, 0.3, 0.12, paint('#dfdfe2'), -0.06, 0, z + (n - ([2, 3, 1][i] - 1) / 2) * 0.17, 0.02, sw)
  })
  const shoe = (x, z, r) => {
    const s = group(x, FLOOR + 0.02, z)
    s.rotation.y = r
    const last = (u, w) => w * (0.36 + 0.2 * Math.sin(u * 2.9) - 0.14 * Math.pow(u, 6))
    const upper = add(surface(22, 14, (u, v) => {
      const a = v * Math.PI
      const h = 0.95 - 0.55 * u + (u > 0.92 ? -(u - 0.92) * 4 : 0)
      return [u * 2.1 - 1.05, 0.2 + Math.sin(a) * h, -Math.cos(a) * last(u, 1)]
    }), paint('#dcdad6', { side: THREE.DoubleSide }), 0, 0, 0, s)
    upper.castShadow = true
    add(new THREE.SphereGeometry(0.3, 12, 8), paint('#23262c'), -0.62, 1.0, 0, s).scale.set(1.3, 0.35, 0.85)
    block(2.2, 0.22, 0.9, paint('#f2f1ee'), 0, 0.13, 0, 0.1, s)
    for (let i = 0; i < 4; i++) bar(V(-0.1 + i * 0.2, 0.93 - i * 0.1, -0.2), V(-0.04 + i * 0.2, 0.9 - i * 0.1, 0.22), 0.035, plate, s)
    return s
  }
  const shoes = [shoe(FAR - 2, DZ - 4.9, 0.5), shoe(FAR - 3.4, DZ - 5.6, 0.25)]
  const tub = add(new THREE.CylinderGeometry(1.35, 1, 2.1, 28, 1, true), paint('#e58bb4', { side: THREE.DoubleSide }), FAR - 2, FLOOR + 1.06, DZ - 9.6)

  // tube light on the corridor ceiling
  block(0.5, 0.25, 8, plate, -13.5, CEIL - 0.2, DZ - 4)
  const glowing = add(new THREE.CylinderGeometry(0.14, 0.14, 7.6, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -13.5, CEIL - 0.45, DZ - 4)
  glowing.rotation.x = Math.PI / 2
  flat(glowing)

  // yellow light that falls out of the room as the door gives way
  const spillMat = new THREE.MeshBasicMaterial({ map: art.texture(softDot('255,190,40')), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })
  const spill = flat(add(new THREE.PlaneGeometry(13, 11), spillMat, FAR - 2, FLOOR + 0.05, DZ - 0.5))
  spill.rotation.x = -Math.PI / 2
  spill.receiveShadow = false

  return {
    scene, door, stairs, shoes, tub, number, switches: sw,
    open(p) {
      door.rotation.y = -p * 3.0
      spillMat.opacity = Math.min(1, p * 2.4) * 0.55
    },
    shadowsDirty: () => (down.shadow.needsUpdate = true)
  }
}
