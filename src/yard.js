// The front of the hostel, from the photo. Its own scene, in metres: the entrance is at
// z = 0 and the visitor walks in from positive z.
import * as THREE from 'three'
import * as art from './art.js'
import { V, kit, paint, span, ease, surface } from './kit.js'

const CREAM = '#dcb765'
const WHITE = '#f1efe9'

function sky() {
  const [c, x] = art.canvas(2048, 1024)
  const g = x.createLinearGradient(0, 0, 0, 1024)
  g.addColorStop(0, '#31507c')
  g.addColorStop(0.5, '#5f83ae')
  g.addColorStop(1, '#a9bdcf')
  x.fillStyle = g
  x.fillRect(0, 0, 2048, 1024)
  const r = art.rng(44)
  const puff = (px, py, w, h, rgb, a) => {
    x.save()
    x.translate(px, py)
    x.scale(w, h)
    const d = x.createRadialGradient(0, 0, 0, 0, 0, 1)
    d.addColorStop(0, `rgba(${rgb},${a})`)
    d.addColorStop(1, `rgba(${rgb},0)`)
    x.fillStyle = d
    x.fillRect(-1, -1, 2, 2)
    x.restore()
  }
  for (let i = 0; i < 26; i++) {
    const cx = r() * 2048
    const cy = 170 + r() * 760
    const len = 160 + r() * 360
    for (let n = 0; n < 26; n++) {
      const u = r() - 0.5
      const lift = (0.5 - Math.abs(u)) * 60
      const px = cx + u * len * 2
      const py = cy - lift * r() + u * 40
      puff(px, py + 20, 60 + r() * 120, 16 + r() * 28, '72,92,124', 0.1)
      puff(px, py, 50 + r() * 110, 12 + r() * 26, cy > 560 ? '238,236,222' : '176,194,216', 0.13)
    }
  }
  return c
}

function tiles() {
  const [c, x] = art.canvas(512, 512)
  const r = art.rng(9)
  for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
    const w = 512 / 12
    const v = r()
    x.fillStyle = `rgb(${168 + v * 42},${62 + v * 26},${44 + v * 18})`
    x.fillRect(i * w, j * 64, w, 64)
    const g = x.createLinearGradient(i * w, 0, (i + 1) * w, 0)
    g.addColorStop(0, 'rgba(50,10,5,.65)')
    g.addColorStop(0.35, 'rgba(255,190,150,.22)')
    g.addColorStop(1, 'rgba(50,10,5,.4)')
    x.fillStyle = g
    x.fillRect(i * w, j * 64, w, 64)
    x.fillStyle = 'rgba(40,8,4,.5)'
    x.fillRect(i * w, j * 64 + 56, w, 8)
  }
  return c
}

function leafCard(seed, hue) {
  const [c, x] = art.canvas(256, 256)
  const r = art.rng(seed)
  for (let i = 0; i < 100; i++) {
    const a = r() * 6.28
    const d = Math.sqrt(r()) * 98
    x.save()
    x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d)
    x.rotate(r() * 6.28)
    x.fillStyle = `hsl(${hue + r() * 22},${27 + r() * 14}%,${24 + r() * 24}%)`
    x.beginPath()
    x.moveTo(0, -20)
    x.quadraticCurveTo(12, 0, 0, 20)
    x.quadraticCurveTo(-12, 0, 0, -20)
    x.fill()
    x.restore()
  }
  return c
}

function speckle(base, dots, seed, n = 5000, size = 512) {
  const [c, x] = art.canvas(size, size)
  const r = art.rng(seed)
  x.fillStyle = base
  x.fillRect(0, 0, size, size)
  for (let i = 0; i < n; i++) {
    x.globalAlpha = 0.12 + r() * 0.3
    x.fillStyle = dots[Math.floor(r() * dots.length)]
    x.fillRect(r() * size, r() * size, 1 + r() * 3, 1 + r() * 3)
  }
  x.globalAlpha = 1
  return c
}

// white wall with rain stains under the bands and dark windows; one pixel is 2.5 cm
function facade(len, windows) {
  const S = 40
  const [c, x] = art.canvas(Math.round(len * S), 440)
  const r = art.rng(Math.round(len * 100) + 1)
  x.fillStyle = WHITE
  x.fillRect(0, 0, c.width, 440)
  for (let i = 0; i < len * 16; i++) {
    x.fillStyle = `rgba(112,108,98,${0.03 + r() * 0.08})`
    x.fillRect(r() * c.width, [44, 184, 330][Math.floor(r() * 3)], 1 + r() * 5, 20 + r() * 90)
  }
  windows.forEach(([wx, w, h, up]) => [104, 246, 384].forEach(y => {
    const px = wx * S - (w * S) / 2
    const py = y - (up || 0) * S - (h * S) / 2
    x.fillStyle = '#b9b3a6'
    x.fillRect(px - 3, py - 3, w * S + 6, h * S + 8)
    const g = x.createLinearGradient(px, py, px + w * S, py + h * S)
    g.addColorStop(0, '#1c2530')
    g.addColorStop(0.5, '#33424f')
    g.addColorStop(1, '#141a21')
    x.fillStyle = g
    x.fillRect(px, py, w * S, h * S)
    x.fillStyle = '#4b4e50'
    for (let m = 1; m < w / 0.7; m++) x.fillRect(px + m * 28, py, 2, h * S)
  }))
  return c
}

function plate() {
  const [c, x] = art.canvas(1024, 128)
  x.fillStyle = CREAM
  x.fillRect(0, 0, 1024, 128)
  x.fillStyle = '#2a2018'
  x.font = '800 84px "Archivo Variable"'
  x.textAlign = 'center'
  x.letterSpacing = '10px'
  x.fillText('HOSTEL 6', 512, 94)
  return c
}

function doorLeaf() {
  const [c, x] = art.canvas(256, 512)
  x.drawImage(art.wood({ base: '#5b3320', dark: '#2d160b', light: '#7d4a2e', seed: 12, w: 512, h: 512 }), 0, 0)
  for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) {
    const g = x.createLinearGradient(0, j * 96, 0, j * 96 + 90)
    g.addColorStop(0, '#46525c')
    g.addColorStop(1, '#1a1e22')
    x.fillStyle = g
    x.fillRect(22 + i * 110, 20 + j * 96, 100, 80)
  }
  return c
}

export function buildYard() {
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog('#a3b6c8', 60, 190)
  const { add, flat, block, group, bar, card } = kit(scene)
  const rand = art.rng(6)
  const map = (c, rep) => paint('#ffffff', { map: art.texture(c, rep) })

  // ---------- light: high thin cloud, soft sun from the left ----------
  scene.add(new THREE.HemisphereLight('#d5e4ff', '#76745c', 2.1))
  const sun = new THREE.DirectionalLight('#fff0d2', 2.3)
  sun.position.set(-22, 30, 30)
  sun.target.position.set(0, 0, 0)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -22, near: 1, far: 90 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun, sun.target)

  const skyMap = art.texture(sky())
  skyMap.wrapS = THREE.MirroredRepeatWrapping
  const dome = card(300, 110, new THREE.MeshBasicMaterial({ map: skyMap, fog: false, toneMapped: false }), 0, 42, -90)
  dome.receiveShadow = false

  // ---------- three storeys at the back, bent inwards at the middle ----------
  const cream = paint(CREAM)
  const white = paint(WHITE)
  const PLAN = [[-34, -19], [-21, -15], [-12, -7], [-6.4, -7], [0, -10.8], [6.4, -7], [12, -7], [21, -15], [34, -19]]
  const small = n => len => Array.from({ length: n }, (_, i) => [(len * (i + 0.5)) / n, 0.42, 1.05])
  const LOOK = [small(7), small(6), () => [[1.5, 1.9, 1.5], [4.7, 0.75, 1.7]], len => [[1.3, 0.42, 1], [2.2, 0.42, 1], [3.6, 0.7, 1.7], [5, 0.42, 1], [5.8, 0.42, 1], [6.9, 0.7, 1.7]].filter(w => w[0] < len)]
  PLAN.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = PLAN[i]
    const len = Math.hypot(bx - ax, bz - az)
    const ry = -Math.atan2(bz - az, bx - ax)
    const wins = i < 4 ? LOOK[i](len) : LOOK[7 - i](len).map(([x, ...o]) => [len - x, ...o])
    const seg = group((ax + bx) / 2, 0, (az + bz) / 2)
    seg.rotation.y = ry
    card(len, 11, map(facade(len, wins)), 0, 5.5, 0, 0, seg)
    ;[[10.45, 1.15], [6.95, 0.95], [3.4, 0.8]].forEach(([y, h]) => block(len + 0.12, h, 0.5, cream, 0, y, 0.1, 0, seg))
    if (i > 0 && i < 7) block(0.3, 11, 0.4, cream, -len / 2, 5.5, 0.12, 0, seg)
  })
  ;[-6.6, 6.6].forEach(x => {
    const t = add(new THREE.CylinderGeometry(3, 3, 1.9, 8), white, x, 12, -11.5)
    t.rotation.y = Math.PI / 8
    add(new THREE.CylinderGeometry(3.15, 3.15, 0.2, 8), white, x, 12.95, -11.5).rotation.y = Math.PI / 8
  })
  bar(V(-3.8, 11, -9.5), V(-3.8, 15, -9.5), 0.04, paint('#5a5d60'))

  // ---------- the two low wings with tiled roofs ----------
  const roofMat = map(tiles(), [1, 1])
  const hip = (x, z, w, d, y, h) => {
    const a = [V(-w / 2, 0, d / 2), V(w / 2, 0, d / 2), V(w / 2, 0, -d / 2), V(-w / 2, 0, -d / 2)]
    const top = V(0, h, 0)
    const pos = []
    const uv = []
    a.forEach((p, i) => {
      const q = a[(i + 1) % 4]
      const len = p.distanceTo(q)
      const up = top.distanceTo(p.clone().lerp(q, 0.5))
      pos.push(...p.toArray(), ...q.toArray(), ...top.toArray())
      uv.push(0, 0, len / 3, 0, len / 6, up / 2.4)
      bar(p.clone().add(V(x, y + 0.02, z)), top.clone().add(V(x, y + 0.02, z)), 0.1, ridge)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    add(g, roofMat, x, y, z)
    block(w - 0.1, 0.22, d - 0.1, paint('#8f3b2b'), x, y - 0.1, z)
  }
  const ridge = paint('#b0492f')
  const glass = paint('#1f2932')
  const bottom = paint('#8d9099')
  ;[-1, 1].forEach(s => {
    block(10.4, 3.1, 6.4, white, s * 9.4, 1.55, -3.4)
    hip(s * 9.2, -3.2, 12, 8.6, 3.2, 2.15)
    block(10.5, 0.35, 0.1, bottom, s * 9.4, 0.18, -0.17)
    ;[[6, 1.25, 1.7], [8.4, 0.9, 1.7]].forEach(([x, w, h]) => {
      block(w + 0.2, h + 0.2, 0.1, paint('#cfc9ba'), s * x, 1.75, -0.19)
      card(w, h, glass, s * x, 1.75, -0.13)
      block(0.05, h, 0.06, paint('#565a5e'), s * x, 1.75, -0.1)
    })
    // open porch at the outer end
    card(2.6, 2.6, paint('#14171a'), s * 11.9, 1.3, -0.17)
    ;[10.4, 13.4].forEach(x => block(0.42, 3.1, 0.5, cream, s * x, 1.55, 0.05))
    block(26, 3.3, 5, white, s * 27.6, 1.65, -8)
    block(26, 0.5, 5.2, cream, s * 27.6, 3.4, -8)
    for (let i = 0; i < 6; i++) card(1.6, 1.3, glass, s * (17 + i * 3.4), 1.9, -5.47)
  })

  // ---------- entrance ----------
  block(8, 1, 5.4, cream, 0, 3.45, -1.3, 0.03)
  card(6, 0.75, map(plate()), 0, 3.47, 1.42)
  ;[-3.3, 3.3].forEach(x => block(0.55, 3, 0.55, cream, x, 1.5, 1, 0.02))
  block(1.9, 3, 0.4, white, -3.15, 1.5, -0.9)
  block(1.9, 3, 0.4, white, 3.15, 1.5, -0.9)
  block(4.5, 0.4, 0.42, paint('#4a2a1a'), 0, 2.8, -0.9)
  const wood = map(doorLeaf())
  const dark = new THREE.MeshBasicMaterial({ color: '#14110f', fog: false })
  card(9, 5, dark, 0, 1.6, -4.2)
  block(4.4, 0.02, 3.4, paint('#8f8c84'), 0, 0.03, -2.4)
  card(1.1, 2.6, wood, -1.66, 1.3, -0.95)
  card(1.1, 2.6, wood, 1.66, 1.3, -0.95)
  const leaves = [-1, 1].map(s => {
    const h = group(s * 1.1, 0, -0.95)
    block(1.09, 2.58, 0.06, wood, -s * 0.55, 1.3, 0, 0, h)
    bar(V(-s * 0.95, 1.05, 0.08), V(-s * 0.95, 1.6, 0.08), 0.025, paint('#c9b071'), h)
    return h
  })

  // ---------- ground ----------
  const ground = (w, d, mat, x, y, z) => {
    const m = flat(add(new THREE.PlaneGeometry(w, d), mat, x, y, z))
    m.rotation.x = -Math.PI / 2
    return m
  }
  const drive = map(speckle('#c3beb2', ['#9d998e', '#d8d4ca', '#84806f'], 3), [4, 4])
  ground(170, 120, map(speckle('#5c7a3a', ['#41602a', '#7a9448', '#36511f', '#8a8a4a'], 5), [34, 24]), 0, 0, 20)
  ground(9.4, 13, drive, 0, 0.02, 7)
  ground(30, 2.4, drive, 0, 0.015, 1.2)
  ground(170, 6.6, map(speckle('#6b6b70', ['#55555a', '#84848a', '#45454a'], 8), [40, 2]), 0, 0.03, 16.2)
  ;[12.8, 19.6].forEach(z => [-1, 1].forEach(s => block(80, 0.16, 0.25, paint('#d6d2c5'), s * (z < 15 ? 44.8 : 40), 0.08, z)))
  // joints in the driveway slabs
  for (let i = 0; i < 6; i++) ground(9.4, 0.04, paint('#8c887c'), 0, 0.03, 2.4 + i * 2)
  ground(0.04, 12, paint('#8c887c'), 0, 0.03, 7)

  // ---------- plants: cards of painted leaves, each facing out from the middle of its clump ----------
  const cards = [[21, 88], [22, 96]].map(([s, h]) => paint('#ffffff', { map: art.texture(leafCard(s, h)), alphaTest: 0.45, side: THREE.DoubleSide }))
  const quad = new THREE.PlaneGeometry(1, 1)
  const o = new THREE.Object3D()
  const tint = new THREE.Color()
  const clump = (n, size, place, parent, mat = cards[0], shade = 1) => {
    const inst = new THREE.InstancedMesh(quad, mat, n)
    for (let i = 0; i < n; i++) {
      const [p, out, light] = place(i)
      o.position.copy(p)
      o.lookAt(p.clone().add(out).add(V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.9)))
      o.rotateZ(rand() * 6)
      o.scale.setScalar(size * (0.7 + rand() * 0.6))
      o.updateMatrix()
      inst.setMatrixAt(i, o.matrix)
      inst.setColorAt(i, tint.setScalar(shade * light))
    }
    inst.castShadow = inst.receiveShadow = true
    parent.add(inst)
    return inst
  }
  const ball = () => {
    const a = rand() * 6.283
    const y = rand() * 2 - 1
    const q = Math.sqrt(1 - y * y)
    return V(Math.cos(a) * q, y, Math.sin(a) * q)
  }
  const bark = map(speckle('#6d5440', ['#4a3728', '#8d725a', '#3a2a1f'], 17, 6000), [1, 3])
  const sway = []
  const tree = (x, z, s, seedTurn) => {
    const t = group(x, 0, z)
    t.scale.setScalar(s)
    t.rotation.y = seedTurn
    const limb = (pts, r) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 8), bark, 0, 0, 0, t)
    limb([V(0, -0.2, 0), V(0.1, 2, 0), V(-0.1, 4.6, 0.1)], 0.36)
    limb([V(-0.05, 3.2, 0), V(-1.4, 5.4, 0.3), V(-3.2, 7.4, 0.4)], 0.18)
    limb([V(0, 3.8, 0), V(1.3, 5.8, -0.3), V(2.8, 7.8, 0.2)], 0.2)
    limb([V(-0.1, 4.4, 0.1), V(0.2, 6.6, 0.8), V(0.1, 9, 0.6)], 0.17)
    const crown = group(0, 0, 0, t)
    const blobs = [[0, 9.6, 0, 3], [-3.1, 8, 0.6, 2.4], [3, 8.4, 0.2, 2.5], [-1.6, 11.4, 0, 2.3], [1.7, 11.8, 0.4, 2.3], [0.4, 7.7, 2, 2.1], [-4.6, 6.7, 0.4, 1.4], [4.5, 6.9, 0.6, 1.5], [0, 13.4, 0, 1.6]]
    clump(620, 1.55, i => {
      const [bx, by, bz, br] = blobs[i % blobs.length]
      const d = ball()
      return [V(bx, by, bz).addScaledVector(d, br * (0.72 + rand() * 0.38)), d, 0.75 + (by + d.y * br - 6) * 0.075]
    }, crown, cards[0], 0.86)
    // ragged edges hanging off the lower branches
    sway.push({ g: crown, a: rand() * 6 })
    return t
  }
  const trees = [tree(-12.6, 11.2, 1.12, 0.3), tree(13, 11, 1.12, 2.4)]
  tree(-25, 3, 1, 1)
  tree(26, 2, 1.05, 4)

  const hedge = (x, z, w, d, h) => {
    block(w - 0.2, h - 0.1, d - 0.2, paint('#27401c'), x, h / 2 - 0.05, z, 0.25)
    clump(Math.round(w * d * 26), 0.5, () => {
      const side = rand()
      const u = (rand() - 0.5) * w
      const v = (rand() - 0.5) * d
      const y = rand() * h
      if (side < 0.42) return [V(x + u, h, z + v), V(0, 1, 0.25), 1.1]
      if (side < 0.8) return [V(x + u, y, z + d / 2), V(0, 0.35, 1), 0.65 + (y / h) * 0.45]
      return [V(x + Math.sign(u) * w * 0.5, y, z + v), V(Math.sign(u), 0.3, 0), 0.6 + (y / h) * 0.4]
    }, scene, cards[1])
  }
  // the walk up to the road: only tall screens stand far enough back to see it
  ground(5, 60, map(speckle('#c3beb2', ['#9d998e', '#d8d4ca', '#84806f'], 3), [2, 24]), 0, 0.02, 50)
  for (let i = 0; i < 12; i++) ground(5, 0.05, paint('#8c887c'), 0, 0.03, 21 + i * 3)
  ;[-1, 1].forEach(s => {
    hedge(s * 3.6, 41, 1.3, 9, 0.8)
    hedge(s * 3.6, 53, 1.3, 9, 0.8)
  })
  const bushes = []
  ;[-1, 1].forEach(s => {
    hedge(s * 6, 7.2, 1.7, 5.6, 0.95)
    hedge(s * 9, 9.4, 6.4, 1.3, 0.85)
    hedge(s * 16.8, 5, 6, 1.5, 0.9)
    const cone = group(s * 5.5, 0, 3)
    add(new THREE.CapsuleGeometry(0.42, 1.9, 4, 12), paint('#1f3a1a'), 0, 1.4, 0, cone)
    clump(300, 0.42, () => {
      const y = rand()
      const a = rand() * 6.28
      const r = 0.58 * Math.sqrt(Math.max(0.05, 1 - Math.pow(y * 2 - 1, 4)))
      return [V(Math.cos(a) * r, 0.15 + y * 2.6, Math.sin(a) * r), V(Math.cos(a), 0.3, Math.sin(a)), 0.7 + y * 0.3]
    }, cone, cards[1], 0.85)
    const b = group(s * 9.6, 0, 6)
    add(new THREE.SphereGeometry(1.1, 14, 10), paint('#2a4a1c'), 0, 0.95, 0, b)
    clump(330, 0.75, () => {
      const d = ball()
      d.y = Math.abs(d.y)
      return [V(d.x * 1.5, 0.25 + d.y * 1.75, d.z * 1.4), d, 0.75 + d.y * 0.45]
    }, b, cards[0], 1.15)
    bushes.push(cone, b)
  })

  // ---------- a red 125 parked on the road ----------
  const bike = group(3.3, 0.03, 15)
  bike.rotation.set(-0.09, 0.14, 0)
  const red = paint('#b3201f')
  const black = paint('#18191b')
  const chrome = paint('#b8bec5')
  const W = 0.31
  ;[-0.64, 0.64].forEach(x => {
    add(new THREE.TorusGeometry(W - 0.03, 0.045, 8, 32), black, x, W, 0, bike)
    add(new THREE.TorusGeometry(W - 0.09, 0.018, 6, 28), chrome, x, W, 0, bike)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI
      const d = V(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0)
      bar(V(x, W, 0).add(d), V(x, W, 0).sub(d), 0.004, chrome, bike)
    }
    add(new THREE.TorusGeometry(W + 0.04, 0.03, 6, 20, 1.9), red, x, W, 0, bike).rotation.z = 0.65
  })
  const tank = add(new THREE.SphereGeometry(0.2, 18, 12), red, 0.14, 0.86, 0, bike)
  tank.scale.set(1.3, 0.7, 0.72)
  block(0.68, 0.1, 0.24, black, -0.4, 0.86, 0, 0.045, bike)
  block(0.34, 0.2, 0.13, red, -0.32, 0.68, 0, 0.05, bike)
  block(0.3, 0.3, 0.2, chrome, 0.06, 0.45, 0, 0.05, bike)
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12), chrome, 0.16, 0.62, 0, bike)
  ;[-0.09, 0.09].forEach(z => {
    bar(V(0.64, W, z), V(0.42, 0.98, z), 0.02, chrome, bike)
    bar(V(-0.64, W, z), V(-0.5, 0.8, z), 0.022, chrome, bike)
    bar(V(-0.64, W, z), V(0, 0.36, z), 0.02, black, bike)
  })
  bar(V(0.42, 0.95, 0), V(0.1, 0.4, 0), 0.025, black, bike)
  bar(V(0.12, 0.32, 0.13), V(-0.9, 0.36, 0.15), 0.035, chrome, bike)
  bar(V(0.36, 1.06, -0.34), V(0.36, 1.06, 0.34), 0.014, chrome, bike)
  add(new THREE.SphereGeometry(0.09, 14, 10), chrome, 0.56, 0.92, 0, bike)
  bar(V(-0.1, 0.4, 0.05), V(-0.2, 0, 0.26), 0.014, black, bike)

  // ---------- birds over the roof ----------
  const wing = new THREE.BufferGeometry()
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, 0, 0, -0.14, 0.75, 0, -0.06], 3))
  wing.computeVertexNormals()
  const birdMat = new THREE.MeshBasicMaterial({ color: '#1c2430', side: THREE.DoubleSide })
  const birds = Array.from({ length: 6 }, (_, i) => {
    const b = group()
    const w = [1, -1].map(s => {
      const m = flat(add(wing, birdMat, 0, 0, 0, b))
      m.scale.x = s
      return m
    })
    return { b, w, a: i * 0.5 + rand(), r: 9 + rand() * 7, y: 14.5 + rand() * 3.4 }
  })

  const live = t => {
    birds.forEach(({ b, w, a, r, y }) => {
      const p = t * 0.22 + a
      b.position.set(Math.cos(p) * r - 2, y + Math.sin(p * 2) * 0.6, -13 + Math.sin(p) * 6)
      b.rotation.y = -p + Math.PI
      const f = Math.sin(t * 7 + a * 9) * 0.6 * (0.4 + 0.6 * Math.max(0, Math.sin(t * 0.8 + a * 5)))
      w[0].rotation.z = f
      w[1].rotation.z = -f
    })
    sway.forEach(({ g, a }) => {
      g.rotation.z = Math.sin(t * 0.8 + a) * 0.008
      g.rotation.x = Math.sin(t * 0.6 + a * 2) * 0.008
    })
    skyMap.offset.x = t * 0.0009
  }
  live(0)

  return {
    scene, bike, trees, bushes, leaves, entrance: new THREE.Box3(V(-3.4, 0, -1.4), V(3.4, 4, 1.4)),
    live,
    // both leaves swing in ahead of the visitor
    open: p => leaves.forEach((h, i) => (h.rotation.y = (i ? 1 : -1) * -1.45 * ease(span(p, 0, 1)))),
    shadowsDirty: () => (sun.shadow.needsUpdate = true)
  }
}
