// The front of the hostel, from the photo. Its own scene, in metres: the entrance is at
// z = 0 and the visitor walks in from positive z.
import * as THREE from 'three'
import * as art from './art.js'
import { surf, timber, bake, phone } from './surface.js'
import { V, kit, span, ease } from './kit.js'

// one unit is a metre here and a seventh of one in the room
const paint = (color, o = {}) => surf(color, { unit: 1 / 7, ...o })

const CREAM = '#c9a35a'
const WHITE = '#e6e3da'

// after the sun has gone: orange along the horizon, pink above it, dark mauve overhead, and
// heavy cloud that only catches the light from below
const SKY = `
void main() {
  vec2 u = vUv;
  float up = u.y;
  float side = exp(-pow((u.x - .43) * 3.2, 2.));
  vec3 low = mix(vec3(.95, .25, .09), vec3(1.7, .52, .10), side);
  vec3 mid = mix(vec3(.42, .085, .13), vec3(.86, .17, .13), side);
  vec3 high = vec3(.15, .05, .13);
  vec3 sky = mix(low, mid, smoothstep(.20, .37, up));
  sky = mix(sky, high, smoothstep(.34, .62, up));
  sky = mix(sky, vec3(.045, .03, .085), smoothstep(.58, 1., up));
  // clouds lie flat and long, and get longer towards the horizon
  vec2 p = vec2(u.x, pow(up, 1.35));
  vec2 bend = vec2(fbm(fract(p), vec2(3., 6.), 5), fbm(fract(p + .31), vec2(3., 6.), 5)) - .5;
  vec2 q = fract(p + bend * vec2(.12, .05));
  float bank = fbm(q, vec2(4., 13.), 8);
  float below = fbm(fract(q - vec2(.004, .016)), vec2(4., 13.), 8);
  float body = smoothstep(.47, .68, bank);
  float lit = clamp((bank - below) * 5. + .32, 0., 1.);
  vec3 glow = mix(vec3(1.6, .42, .10), vec3(.86, .16, .19), smoothstep(.24, .55, up)) * mix(.55, 1.15, side);
  glow *= smoothstep(1., .42, up);
  vec3 cloud = mix(vec3(.075, .04, .08), glow, lit * lit);
  sky = mix(sky, cloud, body * .95);
  float streak = smoothstep(.55, .8, fbm(fract(q + .47), vec2(3., 34.), 6));
  sky += glow * streak * .28 * (1. - body);
  sky += vec3(1.5, .55, .2) * .5 * exp(-pow(length((u - vec2(.43, .22)) * vec2(2.6, 6.)), 2.));
  gl_FragColor = vec4(sky, 1.);
}`

// a spray of leaves on twigs: each leaf has a bright and a dark half and a pale rib
function leafCard(seed, hue) {
  const [c, x] = art.canvas(1024, 1024)
  const r = art.rng(seed)
  x.translate(512, 512)
  const leaf = (px, py, a, s, deep) => {
    x.save()
    x.translate(px, py)
    x.rotate(a)
    x.scale(s, s * (0.75 + r() * 0.35))
    const h = hue + (r() - 0.5) * 26 - (r() > 0.93 ? 34 : 0)
    const l = (21 + r() * 17) * (1 - deep * 0.4)
    ;[-1, 1].forEach(k => {
      x.fillStyle = `hsl(${h},${40 + r() * 14}%,${l + (k > 0 ? 5 : 0)}%)`
      x.beginPath()
      x.moveTo(0, 0)
      x.bezierCurveTo(14, k * 17, 42, k * 20, 68, 0)
      x.fill()
    })
    x.strokeStyle = `hsla(${h - 8},30%,${l + 17}%,.7)`
    x.lineWidth = 1.5
    x.beginPath()
    x.moveTo(-6, 0)
    x.lineTo(64, 0)
    for (let i = 1; i < 5; i++) [-1, 1].forEach(k => {
      x.moveTo(i * 11, 0)
      x.lineTo(i * 11 + 11, k * 10)
    })
    x.stroke()
    x.restore()
  }
  for (let layer = 0; layer < 3; layer++) for (let t = 0; t < 13; t++) {
    let a = r() * 6.28
    let [px, py] = [Math.cos(a) * r() * 150, Math.sin(a) * r() * 150]
    for (let n = 0; n < 9; n++) {
      a += (r() - 0.5) * 0.7
      const [qx, qy] = [px + Math.cos(a) * 36, py + Math.sin(a) * 36]
      if (Math.hypot(qx, qy) > 425) break
      x.strokeStyle = '#2c2419'
      x.lineWidth = 5 - n * 0.4
      x.beginPath()
      x.moveTo(px, py)
      x.lineTo(qx, qy)
      x.stroke()
      ;[-1, 1].forEach(k => leaf(qx, qy, a + k * (0.6 + r() * 0.6), 0.75 + r() * 0.5, 1 - layer / 2))
      ;[px, py] = [qx, qy]
    }
  }
  return c
}

// white wall with rain stains under the bands; one pixel is 2.5 cm
function facade(len) {
  const S = 40
  const [c, x] = art.canvas(Math.round(len * S), 440)
  const r = art.rng(Math.round(len * 100) + 1)
  x.fillStyle = WHITE
  x.fillRect(0, 0, c.width, 440)
  for (let i = 0; i < len * 16; i++) {
    x.fillStyle = `rgba(112,108,98,${0.03 + r() * 0.08})`
    x.fillRect(r() * c.width, [44, 184, 330][Math.floor(r() * 3)], 1 + r() * 5, 20 + r() * 90)
  }
  return c
}

function plate() {
  const [c, x] = art.canvas(1024, 128)
  x.fillStyle = CREAM
  x.fillRect(0, 0, 1024, 128)
  x.fillStyle = '#2a2018'
  x.font = '900 88px "Inter Variable"'
  x.textAlign = 'center'
  x.letterSpacing = '-2px'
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

export function buildYard(renderer) {
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog('#a4566a', 40, 230)
  const { add, flat, block, group, bar, card } = kit(scene, 0.02)
  const rand = art.rng(6)
  const map = (c, o = {}) => paint('#ffffff', { map: art.texture(c), ...o })

  // ---------- light: the last sun, low from the left ----------
  const sun = new THREE.DirectionalLight('#ff9a5e', 2.6)
  sun.position.set(-30, 15, 30)
  sun.target.position.set(0, 0, 0)
  sun.castShadow = true
  sun.shadow.mapSize.set(phone ? 2048 : 4096, phone ? 2048 : 4096)
  sun.shadow.radius = 5
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -22, near: 1, far: 90 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun, sun.target)

  const big = Math.min(innerWidth, innerHeight) > 600 ? 1 : 0.5
  const skyMap = bake(renderer, 4096 * big, 1536 * big, SKY, { type: THREE.HalfFloatType, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping })
  const dome = card(300, 110, new THREE.MeshBasicMaterial({ map: skyMap, fog: false, toneMapped: false }), 0, 42, -90)
  dome.receiveShadow = false

  // ---------- three storeys at the back, bent inwards at the middle ----------
  const cream = paint(CREAM, { kind: 'plaster' })
  const white = paint(WHITE, { kind: 'plaster' })
  const glass = paint('#4a4048', { roughness: 0.08, metalness: 0.75, bump: 0.25, vary: 0.5, gloss: 0.05, rim: 0.3 })
  // window bars and panes are gathered here and drawn in two calls
  const bars = []
  const panes = []
  const lamplit = [] // rooms with someone in
  const evening = art.rng(105)
  const spot = new THREE.Object3D()
  const windowAt = (parent, x, y, w, h) => {
    parent.updateMatrixWorld()
    const put = (list, px, py, pz, sx, sy, sz) => {
      spot.position.set(px, py, pz)
      spot.scale.set(sx, sy, sz)
      spot.updateMatrix()
      list.push(spot.matrix.clone().premultiply(parent.matrixWorld))
    }
    put(evening() < 0.3 ? lamplit : panes, x, y, 0.02, w, h, 0.02)
    ;[-1, 1].forEach(s => {
      put(bars, x + s * (w / 2 + 0.03), y, 0.06, 0.1, h + 0.16, 0.16)
      put(bars, x, y + s * (h / 2 + 0.03), 0.06, w + 0.16, 0.1, 0.16)
    })
    put(bars, x, y - h / 2 - 0.09, 0.1, w + 0.34, 0.07, 0.28)
    for (let m = 1; m < w / 0.7; m++) put(bars, x - w / 2 + m * 0.7, y, 0.045, 0.045, h, 0.05)
  }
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
    card(len, 11, map(facade(len), { kind: 'plaster', roughness: 0.9 }), 0, 5.5, 0, 0, seg)
    wins.forEach(([wx, w, h, up]) => [8.4, 4.85, 1.4].forEach(wy => windowAt(seg, wx - len / 2, wy + (up || 0), w, h)))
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
  const roofMat = paint('#a04a32', { kind: 'tile', roughness: 0.75 })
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
      uv.push(0, 0, len, 0, len / 2, up)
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
  const wood = map(doorLeaf(), { roughness: 0.3 })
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
  const drive = paint('#aba596', { kind: 'concrete', roughness: 0.9 })
  const turf = '#5d7331'
  ground(170, 120, paint(turf, { kind: 'lawn', roughness: 1 }), 0, 0, 20)
  ground(9.4, 13, drive, 0, 0.02, 7)
  ground(30, 2.4, drive, 0, 0.015, 1.2)
  ground(170, 6.6, paint('#4c4d50', { kind: 'asphalt', roughness: 0.92 }), 0, 0.03, 16.2)
  ;[12.8, 19.6].forEach(z => [-1, 1].forEach(s => block(80, 0.16, 0.25, paint('#b9b4a6', { kind: 'concrete' }), s * (z < 15 ? 44.8 : 40), 0.08, z)))
  // joints in the driveway slabs
  for (let i = 0; i < 6; i++) ground(9.4, 0.04, paint('#8c887c'), 0, 0.03, 2.4 + i * 2)
  ground(0.04, 12, paint('#8c887c'), 0, 0.03, 7)

  // ---------- plants: cards of painted leaves, each facing out from the middle of its clump ----------
  const cards = [[21, 88], [22, 96]].map(([s, h]) => paint('#ffffff', { kind: 'satin', roughness: 0.5, thin: 0.6, rim: 0.25, map: art.texture(leafCard(s, h)), alphaToCoverage: true, alphaTest: 0.4, side: THREE.DoubleSide }))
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
      inst.setColorAt(i, tint.setRGB(shade * light * (0.9 + rand() * 0.25), shade * light, shade * light * (0.8 + rand() * 0.3)))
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
  const bark = paint('#6a5645', { kind: 'bark', roughness: 0.95 })
  const tree = (x, z, s, seedTurn) => {
    const t = group(x, 0, z)
    t.scale.setScalar(s)
    t.rotation.y = seedTurn
    const limb = (pts, r) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 18), bark, 0, 0, 0, t)
    limb([V(0, -0.2, 0), V(0.1, 2, 0), V(-0.1, 4.6, 0.1)], 0.36)
    limb([V(-0.05, 3.2, 0), V(-1.4, 5.4, 0.3), V(-3.2, 7.4, 0.4)], 0.18)
    limb([V(0, 3.8, 0), V(1.3, 5.8, -0.3), V(2.8, 7.8, 0.2)], 0.2)
    limb([V(-0.1, 4.4, 0.1), V(0.2, 6.6, 0.8), V(0.1, 9, 0.6)], 0.17)
    const crown = group(0, 0, 0, t)
    const blobs = [[0, 9.6, 0, 3], [-3.1, 8, 0.6, 2.4], [3, 8.4, 0.2, 2.5], [-1.6, 11.4, 0, 2.3], [1.7, 11.8, 0.4, 2.3], [0.4, 7.7, 2, 2.1], [-4.6, 6.7, 0.4, 1.4], [4.5, 6.9, 0.6, 1.5], [0, 13.4, 0, 1.6]]
    clump(900 * big, 1.75 / Math.sqrt(big), i => {
      const [bx, by, bz, br] = blobs[i % blobs.length]
      const d = ball()
      return [V(bx, by, bz).addScaledVector(d, br * (0.72 + rand() * 0.38)), d, 0.75 + (by + d.y * br - 6) * 0.075]
    }, crown, cards[0], 0.86)
    return t
  }
  const trees = [tree(-12.6, 11.2, 1.12, 0.3), tree(13, 11, 1.12, 2.4)]
  tree(-25, 3, 1, 1)
  tree(26, 2, 1.05, 4)

  const hedge = (x, z, w, d, h) => {
    block(w - 0.2, h - 0.1, d - 0.2, paint('#27401c'), x, h / 2 - 0.05, z, 0.25)
    clump(Math.round(w * d * 24), 0.62, () => {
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
  ground(5, 60, drive, 0, 0.02, 50)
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
    clump(300, 0.55, () => {
      const y = rand()
      const a = rand() * 6.28
      const r = 0.58 * Math.sqrt(Math.max(0.05, 1 - Math.pow(y * 2 - 1, 4)))
      return [V(Math.cos(a) * r, 0.15 + y * 2.6, Math.sin(a) * r), V(Math.cos(a), 0.3, Math.sin(a)), 0.7 + y * 0.3]
    }, cone, cards[1], 0.85)
    const b = group(s * 9.6, 0, 6)
    add(new THREE.SphereGeometry(1.1, 14, 10), paint('#2a4a1c'), 0, 0.95, 0, b)
    clump(420, 0.8, () => {
      const d = ball()
      d.y = Math.abs(d.y)
      return [V(d.x * 1.5, 0.25 + d.y * 1.75, d.z * 1.4), d, 0.75 + d.y * 0.45]
    }, b, cards[0], 1.15)
    bushes.push(cone, b)
  })

  for (const [list, mat] of [[bars, paint('#cfcabc')], [panes, glass], [lamplit, paint('#1a0d04', { roughness: 0.3, bump: 0, emissive: '#ff8a24', emissiveIntensity: 1.7 })]]) {
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length)
    list.forEach((m, i) => inst.setMatrixAt(i, m))
    inst.castShadow = inst.receiveShadow = true
    scene.add(inst)
  }
  // ---------- grass: tufts of bent blades along the road and round the hedges ----------
  const tuft = []
  const tuftUv = []
  for (let i = 0; i < 9; i++) {
    const a = rand() * 6.28
    const b = rand() * 6.28
    const [x, z] = [Math.cos(b) * 0.05, Math.sin(b) * 0.05]
    const h = 0.09 + rand() * 0.1
    const lean = 0.02 + rand() * 0.07
    const [cx, cz] = [Math.cos(a) * 0.006, Math.sin(a) * 0.006]
    const [mx, mz] = [x - Math.sin(a) * lean * 0.4, z + Math.cos(a) * lean * 0.4]
    tuft.push(x - cx, 0, z - cz, x + cx, 0, z + cz, mx + cx, h * 0.6, mz + cz, x - cx, 0, z - cz, mx + cx, h * 0.6, mz + cz, mx - cx, h * 0.6, mz - cz, mx - cx, h * 0.6, mz - cz, mx + cx, h * 0.6, mz + cz, x - Math.sin(a) * lean, h, z + Math.cos(a) * lean)
    for (let k = 0; k < 9; k++) tuftUv.push(0, 0)
  }
  const tuftGeo = new THREE.BufferGeometry()
  tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(tuft, 3))
  tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(tuft.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  tuftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tuftUv, 2))
  const grass = new THREE.InstancedMesh(tuftGeo, paint('#ffffff', { thin: 0.6, rim: 0, vary: 0, bump: 0, roughness: 0.7, side: THREE.DoubleSide }), 9000 * big)
  for (let i = 0; i < grass.count; i++) {
    const s = rand() > 0.5 ? 1 : -1
    if (i % 5) o.position.set(s * (4.75 + rand() * 15), 0, 8.4 + rand() * 4.2)
    else o.position.set(s * (2.6 + Math.pow(rand(), 2) * 5), 0, 19.9 + rand() * 24)
    o.rotation.set(0, rand() * 6.28, 0)
    o.scale.setScalar(0.7 + rand() * 0.8)
    o.updateMatrix()
    grass.setMatrixAt(i, o.matrix)
    grass.setColorAt(i, tint.setHSL(0.21 + rand() * 0.06, 0.45, 0.16 + rand() * 0.13))
  }
  grass.receiveShadow = true
  scene.add(grass)

  // ---------- a red 125 parked on the road ----------
  const bike = group(3.3, 0.03, 15)
  bike.rotation.set(-0.09, 0.14, 0)
  const red = paint('#9c1515', { roughness: 0.16, bump: 0.1, rim: 0.5 })
  const black = paint('#18191b', { kind: 'pebble' })
  const chrome = paint('#dfe3e6', { roughness: 0.12, metalness: 1, bump: 0.05 })
  const W = 0.31
  ;[-0.64, 0.64].forEach(x => {
    add(new THREE.TorusGeometry(W - 0.03, 0.045, 16, 64), black, x, W, 0, bike)
    add(new THREE.TorusGeometry(W - 0.09, 0.018, 10, 48), chrome, x, W, 0, bike)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI
      const d = V(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0)
      bar(V(x, W, 0).add(d), V(x, W, 0).sub(d), 0.004, chrome, bike)
    }
    add(new THREE.TorusGeometry(W + 0.04, 0.03, 6, 20, 1.9), red, x, W, 0, bike).rotation.z = 0.65
  })
  const tank = add(new THREE.SphereGeometry(0.2, 48, 32), red, 0.14, 0.86, 0, bike)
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
  add(new THREE.SphereGeometry(0.09, 32, 20), chrome, 0.56, 0.92, 0, bike)
  bar(V(-0.1, 0.4, 0.05), V(-0.2, 0, 0.26), 0.014, black, bike)

  // ---------- birds over the roof ----------
  const wing = new THREE.BufferGeometry()
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, 0, 0, -0.14, 0.75, 0, -0.06], 3))
  wing.computeVertexNormals()
  const birdMat = new THREE.MeshBasicMaterial({ color: '#1c2430', side: THREE.DoubleSide })
  const air = new THREE.Scene()
  const birds = Array.from({ length: 6 }, (_, i) => {
    const b = group(0, 0, 0, air)
    const w = [1, -1].map(s => {
      const m = flat(add(wing, birdMat, 0, 0, 0, b))
      m.scale.x = s
      return m
    })
    return { b, w, a: i * 0.5 + rand(), r: 5 + rand() * 4, y: 14.5 + rand() * 3.4 }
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
  }
  live(0)

  return {
    air, lamps: [{ light: sun, move: (p, a, b) => { p.x += a * 1.6; p.y += b * 1.6 } }],
    scene, bike, trees, bushes, leaves, entrance: new THREE.Box3(V(-3.4, 0, -1.4), V(3.4, 4, 1.4)),
    live,
    // both leaves swing in ahead of the visitor
    open: p => leaves.forEach((h, i) => (h.rotation.y = (i ? 1 : -1) * -1.45 * ease(span(p, 0, 1)))),
    shadowsDirty: () => (sun.shadow.needsUpdate = true)
  }
}
