// Room 105, modelled from the desk photo. The desktop surface is y = 0,
// the back wall is z = -3, and one metre is about 7 units.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as art from './art.js'
import { W, H } from './screens.js'
import { buildBooks } from './books.js'
import { buildLetter } from './letter.js'
import { buildBedroom } from './bedroom.js'

const FLOOR = -5.2
const CEIL = 13

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o })
const V = (x, y, z) => new THREE.Vector3(x, y, z)

export function buildRoom(scene) {
  const animated = {}

  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = shadow
    m.receiveShadow = true
    parent.add(m)
    return m
  }
  const box = (w, h, d, mat, x, y, z, parent, r = 0) =>
    add(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent)

  // ---------- shell ----------
  const bump = art.texture(art.plaster(), [3, 3])
  bump.colorSpace = THREE.NoColorSpace
  const wall = std('#d8cfba', { bumpMap: bump, bumpScale: 1.2, roughness: 0.95 })
  const darkWood = std('#ffffff', { map: art.texture(art.wood({ base: '#24170f', dark: '#0d0705', light: '#3a261a', seed: 3 })), roughness: 0.55 })
  const roomH = CEIL - FLOOR
  const midY = (CEIL + FLOOR) / 2

  const plane = (w, h, x, y, z, ry, mat = wall) => {
    const m = add(new THREE.PlaneGeometry(w, h), mat, x, y, z, scene, false)
    m.rotation.y = ry
    return m
  }
  plane(26, roomH, 9.1, midY, -3, 0)
  // chamfered corner that holds the knight print
  const cornerA = V(-3.9, 0, -3)
  const cornerB = V(-5.7, 0, -1.3)
  const cornerLen = cornerA.distanceTo(cornerB)
  const cornerRy = Math.atan2(cornerA.z - cornerB.z, cornerA.x - cornerB.x) * -1
  const corner = plane(cornerLen, roomH, -4.8, midY, -2.15, cornerRy)
  // ---------- desk and overhead cabinet ----------
  const deskTex = art.texture(art.wood({ base: '#93602f', dark: '#59300f', light: '#bd8547' }))
  box(11.3, 0.26, 6, std('#ffffff', { map: deskTex, roughness: 0.42 }), -0.05, -0.13, 0)
  box(11.5, 0.7, 0.2, darkWood, 0, -0.62, 2.85)
  box(0.3, 5, 5.8, darkWood, -5.5, -2.75, 0)
  box(0.3, 5, 5.8, darkWood, 5.6, -2.75, 0)
  // open shelf: two bays, the left one with a shelf across its middle
  const shelfWood = std('#ffffff', { map: art.texture(art.wood({ base: '#6b3f22', dark: '#371c0d', light: '#8f5a33', seed: 61 })), roughness: 0.6 })
  const SX = 0.1
  box(11.6, 5.4, 0.1, darkWood, SX, 8.3, -2.93)
  box(11.6, 0.22, 3, shelfWood, SX, 5.71, -1.5)
  box(11.6, 0.2, 3, shelfWood, SX, 10.9, -1.5)
  ;[SX - 5.72, -1.75, SX + 5.72].forEach(x => box(0.16, 5.2, 2.96, shelfWood, x, 8.3, -1.5))
  box(3.7, 0.16, 2.9, shelfWood, -3.7, 8.35, -1.5)
  const under = add(new THREE.PlaneGeometry(11.4, 3), std('#ffffff', { map: art.texture(art.wood({ base: '#c79055', dark: '#7a4a1f', light: '#e0b077', seed: 19 })) }), 0.1, 5.58, -1.5, scene, false)
  under.rotation.x = Math.PI / 2

  // ---------- tube light wrapped in yellow cellophane ----------
  const tube = new THREE.Group()
  tube.position.set(1, 4.75, -2.72)
  tube.rotation.z = 0.045
  scene.add(tube)
  box(8.4, 0.16, 0.22, std('#d9d5c8'), 0, 0.2, -0.1, tube)
  box(0.18, 0.4, 0.3, std('#7c6a45'), -4.2, 0, 0, tube)
  box(0.18, 0.4, 0.3, std('#7c6a45'), 4.2, 0, 0, tube)
  const [wc, wx] = art.canvas(1024, 64)
  const grad = wx.createLinearGradient(0, 0, 1024, 0)
  grad.addColorStop(0, '#d98f00')
  grad.addColorStop(0.08, '#ffc400')
  grad.addColorStop(0.8, '#ffd21f')
  grad.addColorStop(1, '#fff0b0')
  wx.fillStyle = grad
  wx.fillRect(0, 0, 1024, 64)
  const wr = art.rng(8)
  for (let i = 0; i < 46; i++) {
    wx.strokeStyle = wr() > 0.5 ? 'rgba(190,105,0,.45)' : 'rgba(255,250,190,.6)'
    wx.lineWidth = 1 + wr() * 3
    const a = wr() * 1024
    wx.beginPath()
    wx.moveTo(a, wr() * 64)
    wx.quadraticCurveTo(a + 70, wr() * 64, a + 160, wr() * 64)
    wx.stroke()
  }
  const wrapMat = new THREE.MeshBasicMaterial({ map: art.texture(wc) })
  const wrapGeo = new THREE.CylinderGeometry(0.17, 0.17, 8.2, 14, 60, false)
  const wp = wrapGeo.attributes.position
  for (let i = 0; i < wp.count; i++) {
    const k = 1 + (Math.sin(wp.getY(i) * 7 + wp.getX(i) * 30) + Math.sin(wp.getY(i) * 17)) * 0.07
    wp.setX(i, wp.getX(i) * k)
    wp.setZ(i, wp.getZ(i) * k)
  }
  wrapGeo.rotateZ(Math.PI / 2)
  // after rotation u runs around the tube, so remap it along the length
  const uv = wrapGeo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, wp.getX(i) / 8.2 + 0.5, uv.getX(i))
  const wrap = add(wrapGeo, wrapMat, 0, 0, 0, tube, false)
  wrap.receiveShadow = false

  const [gc, gx] = art.canvas(256, 128)
  const gg = gx.createRadialGradient(128, 64, 2, 128, 64, 64)
  gg.addColorStop(0, 'rgba(255,190,50,.75)')
  gg.addColorStop(0.4, 'rgba(255,160,30,.22)')
  gg.addColorStop(1, 'rgba(255,150,20,0)')
  gx.setTransform(2, 0, 0, 1, -128, 0)
  gx.fillStyle = gg
  gx.fillRect(0, 0, 256, 128)
  const glow = add(new THREE.PlaneGeometry(12, 2.6), new THREE.MeshBasicMaterial({ map: art.texture(gc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0.3, tube, false)
  glow.receiveShadow = false

  // two point lights along the tube stand in for an area light, at a fraction of the cost
  const wash = [-1.7, 2.6].map(x => {
    const l = new THREE.PointLight('#ffbb52', 0, 0, 1.6)
    l.position.set(x, 4.0, -1.4)
    scene.add(l)
    return l
  })
  const cool = new THREE.PointLight('#dfe9ff', 0, 7, 1.8)
  cool.position.set(5.1, 4.9, -2.3)
  scene.add(cool)
  const spot = new THREE.SpotLight('#ffc169', 0, 26, 1.25, 0.7, 1.4)
  spot.position.set(0.6, 5.2, -1.5)
  spot.target.position.set(0, 0, 0.7)
  spot.castShadow = true
  spot.shadow.mapSize.set(2048, 2048)
  spot.shadow.bias = -0.0006
  spot.shadow.normalBias = 0.03
  spot.shadow.radius = 6
  spot.shadow.camera.near = 0.3
  spot.shadow.camera.far = 16
  scene.add(spot, spot.target)
  const ambient = new THREE.HemisphereLight('#5a6690', '#241a12', 0.5)
  scene.add(ambient)

  // ---------- prints on the wall ----------
  const prints = []
  const hang = (name, x, y, w, rz) => {
    const [cw, ch, draw] = art.PRINTS[name]
    const [c, ctx] = art.canvas(cw, ch)
    draw(ctx, cw, ch, 0)
    const map = art.texture(c)
    const h = (w * ch) / cw
    const geo = new THREE.PlaneGeometry(w, h, 8, 8)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / w + 0.5
      const v = pos.getY(i) / h + 0.5
      pos.setZ(i, 0.1 * Math.pow(u, 5) * Math.pow(1 - v, 2) + 0.05 * Math.pow(1 - u, 6) * Math.pow(v, 3))
    }
    geo.computeVertexNormals()
    const m = add(geo, art.live(std('#ffffff', { map, roughness: 0.9, side: THREE.DoubleSide })), x, y, -2.97)
    m.rotation.z = rz
    prints.push({ mesh: m, draw: t => { draw(ctx, cw, ch, t); map.needsUpdate = true } })
  }
  hang('lamp', -3.05, 3.55, 0.82, 0.02)
  hang('court', -3.0, 2.5, 1.14, -0.02)
  hang('miniature', -1.72, 2.92, 1.16, 0.012)
  hang('engraving', -0.1, 3.0, 1.42, 0.03)
  hang('robes', 1.62, 3.72, 1.6, -0.02)
  hang('park', 1.66, 2.46, 1.6, 0.015)

  const knightSpot = new THREE.Group()
  knightSpot.position.set(-4.8, 3.0, -2.15)
  knightSpot.rotation.y = cornerRy
  knightSpot.rotation.z = -0.015
  scene.add(knightSpot)
  add(new THREE.PlaneGeometry(1.72, 2.42), std('#ffffff', { map: art.texture(art.knightPoster()), roughness: 0.85 }), 0, 0, 0.03, knightSpot)
  const ks = new THREE.Shape()
  art.knightPath(ks)
  const kGeo = new THREE.ExtrudeGeometry(ks, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 14 })
  kGeo.translate(0, 0, 0.07)
  const knight = add(kGeo, std('#1c120d', { roughness: 0.38 }), -0.14, -1.02, 0.035, knightSpot)
  knight.scale.set(1.72, 1.72, 0.01)
  animated.knight = knight

  // ---------- laptops ----------
  const screenOf = (parent, w, h, x, y, z) => {
    const [c, ctx] = art.canvas(W, H)
    const map = art.texture(c)
    const mat = art.live(new THREE.MeshBasicMaterial({ map, toneMapped: false }))
    const m = add(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent, false)
    m.receiveShadow = false
    return { mesh: m, ctx, map, mat }
  }
  const keys = (parent, w, d, y, z, color, cols, rows) => {
    const kw = w / cols
    const kd = d / rows
    const inst = new THREE.InstancedMesh(new RoundedBoxGeometry(kw * 0.84, 0.03, kd * 0.82, 1, 0.012), std(color, { roughness: 0.6 }), cols * rows)
    const m = new THREE.Matrix4()
    for (let i = 0; i < cols * rows; i++) {
      m.setPosition(-w / 2 + ((i % cols) + 0.5) * kw, y, z - d / 2 + (((i / cols) | 0) + 0.5) * kd)
      inst.setMatrixAt(i, m)
    }
    parent.add(inst)
  }

  const black = std('#17171b', { roughness: 0.45, metalness: 0.3 })
  const steel = std('#101013', { roughness: 0.4, metalness: 0.6 })
  const lap = new THREE.Group()
  lap.position.set(-0.45, 0, -0.55)
  lap.rotation.y = 0.12
  scene.add(lap)
  // stand
  box(2.1, 0.06, 1.5, steel, 0, 0.03, 0.1, lap, 0.02)
  ;[-0.85, 0.85].forEach(x => {
    const leg = box(0.12, 0.95, 0.07, steel, x, 0.45, -0.42, lap)
    leg.rotation.x = -0.25
    box(0.2, 0.12, 0.08, steel, x, 0.24, 1.0, lap, 0.02)
  })
  const deck = new THREE.Group()
  deck.position.set(0, 0.52, 0.12)
  deck.rotation.x = 0.36
  lap.add(deck)
  box(2.75, 0.13, 1.85, black, 0, 0, 0, deck, 0.05)
  keys(deck, 2.4, 0.86, 0.075, -0.32, '#26262c', 16, 6)
  box(0.86, 0.012, 0.56, std('#0d0d10', { roughness: 0.3 }), -0.1, 0.066, 0.52, deck)
  box(0.42, 0.012, 0.3, std('#c9a95a'), -1.05, 0.066, 0.62, deck)
  const lid = new THREE.Group()
  lid.position.set(0, 0.06, -0.92)
  lid.rotation.x = -0.52
  deck.add(lid)
  box(2.75, 1.82, 0.07, black, 0, 0.95, -0.04, lid, 0.03)
  const main = screenOf(lid, 2.56, 1.6, 0, 0.98, 0.002)

  const silver = std('#b9b7b2', { roughness: 0.35, metalness: 0.5 })
  const lap2 = new THREE.Group()
  lap2.position.set(-2.95, 0.05, -1.45)
  lap2.rotation.y = 0.2
  scene.add(lap2)
  box(2.0, 0.07, 1.25, silver, 0, 0, 0.35, lap2, 0.03)
  keys(lap2, 1.75, 0.55, 0.045, 0.14, '#d6d4ce', 14, 5)
  box(0.66, 0.01, 0.38, std('#a5a39d', { roughness: 0.4 }), 0, 0.037, 0.72, lap2)
  const lid2 = new THREE.Group()
  lid2.position.set(0, 0.04, -0.27)
  lid2.rotation.x = -0.24
  lap2.add(lid2)
  box(2.0, 1.36, 0.05, silver, 0, 0.7, -0.03, lid2, 0.02)
  box(1.94, 1.29, 0.01, std('#08080a', { roughness: 0.25 }), 0, 0.71, -0.004, lid2)
  const side = screenOf(lid2, 1.86, 1.1625, 0, 0.72, 0.006)

  const glowLight = new THREE.PointLight('#a9c4ff', 0, 9, 1.7)
  glowLight.position.set(-0.2, 1.7, 0.7)
  scene.add(glowLight)

  // ---------- mouse and cable ----------
  const mouse = new THREE.Group()
  mouse.position.set(1.95, 0, 1.25)
  mouse.rotation.y = -0.35
  scene.add(mouse)
  const mGeo = new THREE.SphereGeometry(0.5, 32, 20)
  mGeo.scale(0.56, 0.52, 0.95)
  const mp = mGeo.attributes.position
  for (let i = 0; i < mp.count; i++) mp.setY(i, Math.max(0, mp.getY(i)))
  mGeo.computeVertexNormals()
  add(mGeo, std('#d9d5cc', { roughness: 0.4 }), 0, 0.03, 0, mouse)
  const led = new THREE.MeshBasicMaterial({ color: '#35e6ff' })
  const ring = add(new THREE.TorusGeometry(0.5, 0.022, 8, 48, Math.PI * 1.1), led, 0, 0.09, 0, mouse, false)
  ring.scale.set(0.565, 0.95, 1)
  ring.rotation.set(Math.PI / 2, 0, -0.16)
  box(0.03, 0.05, 0.13, std('#222'), 0, 0.26, -0.25, mouse)
  const logo = add(new THREE.TorusGeometry(0.05, 0.014, 6, 20, 5), led, 0, 0.285, 0.12, mouse, false)
  logo.rotation.x = -Math.PI / 2
  const mouseLight = new THREE.PointLight('#35e6ff', 0.5, 2.6, 1.8)
  mouseLight.position.set(1.95, 0.22, 1.95)
  scene.add(mouseLight)
  const cable = new THREE.CatmullRomCurve3([V(2.1, 0.12, 0.8), V(2.12, 0.04, 0.4), V(1.8, 0.04, 0.05), V(1.35, 0.04, 0.12), V(1.3, 0.05, -0.3), V(1.75, 0.09, -0.45), V(2.05, 0.05, -0.85), V(1.8, 0.05, -1.35), V(1.35, 0.35, -1.2), V(0.95, 0.72, -0.85)])
  add(new THREE.TubeGeometry(cable, 120, 0.025, 7), std('#e2ddd2'))

  // ---------- bottle, notebook, watch and keys, as they lie in the photo ----------
  const bottle = add(new THREE.LatheGeometry([[0, 0], [0.37, 0], [0.38, 0.05], [0.33, 0.14], [0.33, 1.75], [0.3, 1.9], [0.23, 2.05], [0.23, 2.1]].map(p => new THREE.Vector2(...p)), 40), std('#141414', { roughness: 0.32, metalness: 0.2 }), 5.15, 0, -1.0)
  add(new THREE.CylinderGeometry(0.21, 0.25, 0.4, 32), std('#0d0d0d', { roughness: 0.5 }), 0, 2.3, 0, bottle)
  add(new THREE.CylinderGeometry(0.238, 0.238, 0.03, 32), silver, 0, 2.1, 0, bottle)

  const pad = new THREE.Group()
  pad.position.set(-2.45, 0.01, 1.3)
  pad.rotation.y = -0.2
  pad.scale.setScalar(1.3)
  scene.add(pad)
  const paper = std('#f4f0e4', { roughness: 0.95 })
  box(0.9, 0.07, 1.2, paper, 0, 0.035, 0, pad)
  const pages = [0, 1, 2].map(i => {
    const hinge = new THREE.Group()
    hinge.position.set(0, 0.088 - i * 0.005, -0.6)
    pad.add(hinge)
    const g = new THREE.PlaneGeometry(0.9, 1.2)
    g.rotateX(-Math.PI / 2)
    g.translate(0, 0, 0.6)
    const m = add(g, std('#ffffff', { map: art.texture(art.notePage(i)), roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0, hinge)
    m.castShadow = false
    return hinge
  })
  animated.pages = pages
  for (let i = 0; i < 9; i++) {
    const r = add(new THREE.TorusGeometry(0.05, 0.01, 6, 16), steel, -0.38 + i * 0.095, 0.08, -0.6, pad)
    r.rotation.y = Math.PI / 2
  }
  const pen = new THREE.Group()
  pen.position.set(-1.62, 0.06, 1.15)
  pen.rotation.set(Math.PI / 2, 0, 0.35)
  scene.add(pen)
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 14), std('#dfe6ee', { roughness: 0.3 }), 0, 0, 0, pen)
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 14), std('#1f4fa8', { roughness: 0.35 }), 0, -0.45, 0, pen)
  const jotter = box(0.75, 0.18, 0.6, std('#d8b983', { roughness: 0.9 }), -3.95, 0.09, 0.95)
  jotter.rotation.y = -0.4

  // his painting of the yellow car, propped against the corner
  const painting = new THREE.Group()
  painting.position.set(-4.72, 0, 0.15)
  painting.rotation.set(0, 0.62, 0)
  scene.add(painting)
  const stretched = new THREE.Group()
  stretched.rotation.set(-0.24, 0, 0.0)
  painting.add(stretched)
  box(1.86, 2.5, 0.1, std('#d9b98f'), 0, 1.25, -0.06, stretched)
  add(new THREE.PlaneGeometry(1.86, 2.5), std('#ffffff', { map: art.texture(art.carPainting()), roughness: 0.7 }), 0, 1.25, 0.001, stretched, false)

  // torn cardboard and ribbon on the two walls
  const torn = (seed, w, h, x, y, z, ry) => {
    const m = add(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: art.texture(art.cardboard(seed)), alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide }), x, y, z)
    m.rotation.y = ry
  }
  torn(3, 1.9, 1.9, -5.64, 3.75, 0.1, Math.PI / 2)
  torn(8, 2.6, 2.1, 4.55, 3.85, -2.94, 0)

  // three books that never make it back to the shelf
  const pile = new THREE.Group()
  pile.position.set(3.85, 0, -0.35)
  pile.rotation.y = -0.16
  scene.add(pile)
  ;[['RUMI', '#c2202b', '#2a0608', 1.95, 0.27, 0.06], ['METAPHYSICS', '#7b7e80', '#ffffff', 1.75, 0.26, -0.03], ['POETICS', '#1f7f83', '#eaf4ee', 1.7, 0.13, -0.12]].reduce((y, [t, bg, fg, w, h, turn]) => {
    const b = new THREE.Group()
    b.position.y = y + h / 2
    b.rotation.y = turn
    pile.add(b)
    box(w - 0.03, h - 0.05, 1.12, paper, 0.02, 0, -0.02, b)
    ;[-1, 1].forEach(s => box(w, 0.025, 1.18, std(bg, { roughness: 0.6 }), 0, (s * (h - 0.025)) / 2, 0, b))
    const strip = add(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: art.texture(art.label(t, bg, fg, w / h)), roughness: 0.6 }), 0, 0, 0.592, b)
    strip.castShadow = false
    if (t === 'POETICS') {
      const top = add(new THREE.PlaneGeometry(w, 1.18), std('#ffffff', { map: art.texture(art.poeticsTop()), roughness: 0.7 }), 0, h / 2 + 0.002, 0, b, false)
      top.rotation.x = -Math.PI / 2
    }
    return y + h
  }, 0)

  // brown mat with the steel watch and the keys
  const deskMat = box(2.5, 0.06, 2.3, std('#ffffff', { map: art.texture(art.rug()), roughness: 1 }), 4.3, 0.03, 1.72)
  const watch = new THREE.Group()
  watch.position.set(4.55, 0.33, 1.75)
  watch.rotation.y = -0.45
  scene.add(watch)
  const steelLink = std('#c4c6c8', { roughness: 0.28, metalness: 0.75 })
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    const l = box(0.085, 0.035, 0.24, i % 2 ? steelLink : silver, Math.cos(a) * 0.36, Math.sin(a) * 0.27, 0, watch, 0.01)
    l.rotation.z = a + Math.PI / 2
  }
  const dial = add(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 36), steelLink, -0.2, 0.24, 0.02, watch)
  dial.rotation.z = 0.5
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.086, 36), std('#101215', { roughness: 0.25 }), 0, 0, 0, dial)
  ;[[0, 0.11], [0.09, -0.06], [-0.09, -0.06]].forEach(([a, b]) => add(new THREE.TorusGeometry(0.045, 0.006, 6, 18), steelLink, a, 0.045, b, dial).rotation.x = Math.PI / 2)
  box(0.012, 0.004, 0.14, std('#ffffff'), 0, 0.047, 0.05, dial)
  const brass = std('#a9abad', { roughness: 0.35, metalness: 0.8 })
  ;[[3.62, 2.2, 0.4], [3.72, 2.05, 1.3]].forEach(([x, z, r]) => {
    const k = new THREE.Group()
    k.position.set(x, 0.1, z)
    k.rotation.y = r
    scene.add(k)
    const head = add(new THREE.TorusGeometry(0.1, 0.026, 8, 20), brass, 0, 0, 0, k)
    head.rotation.x = Math.PI / 2
    box(0.3, 0.025, 0.05, brass, 0.24, 0, 0, k)
    box(0.04, 0.025, 0.06, brass, 0.35, 0, 0.05, k)
  })
  const fob = add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 24), std('#1c62c4', { roughness: 0.3 }), 3.95, 0.1, 2.32)
  const buds = fob

  // ---------- club sign, and the king who leaves it ----------
  const R = 1.72
  const sign = new THREE.Group()
  sign.position.set(3.75, R - 0.03, -2.35)
  sign.rotation.set(-0.2, 0, 0)
  scene.add(sign)
  const face = new THREE.MeshStandardMaterial({ map: art.texture(art.signFace()), roughness: 0.75 })
  const rim = std('#0f5a43')
  const disc = add(new THREE.CylinderGeometry(R, R, 0.1, 72), rim, 0, 0, 0, sign)
  disc.rotation.x = Math.PI / 2
  add(new THREE.CircleGeometry(R, 72), face, 0, 0, 0.0515, sign, false)

  const green = std('#0f6b50', { roughness: 0.5 })
  const profile = [[0, 0], [0.46, 0], [0.47, 0.1], [0.4, 0.2], [0.36, 0.36], [0.3, 0.44], [0.33, 0.5], [0.33, 0.55], [0.24, 0.6], [0.2, 1.0], [0.22, 1.42], [0.36, 1.58], [0.37, 1.66], [0.22, 1.7], [0.21, 1.82], [0.36, 2.02], [0.34, 2.1], [0.14, 2.17], [0, 2.19]]
  const king = new THREE.Group()
  add(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 48), green, 0, 0, 0, king)
  box(0.1, 0.36, 0.1, green, 0, 2.34, 0, king, 0.02)
  box(0.27, 0.1, 0.1, green, 0, 2.38, 0, king, 0.02)
  scene.add(king)
  sign.updateMatrixWorld(true)
  const flat = new THREE.Object3D()
  flat.position.set(-0.62, -1.24, 0.06)
  flat.rotation.z = -0.06
  sign.add(flat)
  flat.updateMatrixWorld(true)
  // the unpainted patch he leaves behind
  const ghostShape = new THREE.Shape()
  profile.forEach(([r, y], i) => (i ? ghostShape.lineTo(r, y) : ghostShape.moveTo(r, y)))
  ;[...profile].reverse().forEach(([r, y]) => ghostShape.lineTo(-r, y))
  const ghost = add(new THREE.ShapeGeometry(ghostShape), std('#a3b3a2'), -0.62, -1.24, 0.054, sign, false)
  ghost.rotation.z = -0.06
  const from = { p: flat.getWorldPosition(V()), q: flat.getWorldQuaternion(new THREE.Quaternion()) }
  const to = { p: V(2.35, 0, 0.55), q: new THREE.Quaternion() }
  const ease = t => t * t * (3 - 2 * t)
  const c01 = v => Math.min(1, Math.max(0, v))
  animated.king = p => {
    const puff = ease(c01((p - 0.05) / 0.35))
    const go = ease(c01((p - 0.35) / 0.55))
    king.scale.set(1, 1, 0.015 + 0.985 * puff)
    king.position.lerpVectors(from.p, to.p, go)
    king.position.z += puff * 0.4 * (1 - go)
    king.position.y += Math.sin(go * Math.PI) * 0.8
    king.quaternion.slerpQuaternions(from.q, to.q, go)
    king.rotateY(go * Math.PI * 2)
  }
  animated.king(0)
  animated.kingObject = king


  // ---------- the shelf over the desk ----------
  const books = buildBooks(scene, 2.05, 5.83, -0.42)
  animated.books = books
  const things = new THREE.Group()
  scene.add(things)
  // left bay: notebooks below, a mug and a purple folder above
  ;[['#e9e4d8', 2.2, 0.16], ['#2c3a4c', 2.3, 0.2], ['#f1ede2', 2.0, 0.24]].reduce((y, [c, w, h], i) => {
    box(w, h, 1.6, std(c), -3.9 + i * 0.06, y + h / 2, -1.5, things, 0.02).rotation.y = i * 0.04
    return y + h
  }, 5.83)
  box(0.12, 1.5, 1.1, std('#e3b21f'), -2.2, 6.6, -1.3, things).rotation.z = -0.1
  box(0.7, 0.42, 0.5, std('#b98a52'), -4.1, 6.64, -1.4, things, 0.04)
  const mug = add(new THREE.CylinderGeometry(0.42, 0.38, 0.95, 26), std('#1d2a3d', { roughness: 0.35 }), -2.75, 8.92, -1.2, things)
  const ear = add(new THREE.TorusGeometry(0.24, 0.06, 8, 20), mug.material, 0.45, 0, 0, mug)
  ear.scale.x = 0.8
  box(0.22, 1.7, 1.3, std('#5b2b6e'), -5.1, 9.28, -1.4, things)
  box(1.1, 0.9, 0.9, std('#cfc8ba', { roughness: 1 }), -4.2, 8.88, -1.7, things, 0.2)
  // right bay, behind the books: a yellow bag, a jar and a rolled umbrella
  const bagGeo = new THREE.SphereGeometry(0.75, 22, 14)
  const bg = bagGeo.attributes.position
  for (let i = 0; i < bg.count; i++) {
    const k = 1 + Math.sin(bg.getX(i) * 9 + bg.getY(i) * 5) * 0.16 + Math.sin(bg.getY(i) * 11 + bg.getZ(i) * 7) * 0.05
    bg.setXYZ(i, bg.getX(i) * 1.35 * k, bg.getY(i) * 0.75 * k, bg.getZ(i) * 0.55 * k)
  }
  bagGeo.computeVertexNormals()
  add(bagGeo, std('#8d8a3a', { roughness: 0.6 }), 1.2, 6.3, -2.42, things)
  const jar = add(new THREE.CylinderGeometry(0.33, 0.33, 0.8, 26), std('#8a3315', { roughness: 0.18 }), 3.5, 6.23, -2.5, things)
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 26), std('#ded9cc', { roughness: 0.4, metalness: 0.4 }), 0, 0.46, 0, jar)
  add(new THREE.CylinderGeometry(0.336, 0.336, 0.36, 26), std('#efe8d8'), 0, -0.05, 0, jar)
  const brolly = add(new THREE.CylinderGeometry(0.2, 0.3, 2.6, 18), std('#2b2c30'), -0.3, 6.13, -2.5, things)
  brolly.rotation.set(0, 0, Math.PI / 2)
  // the tube sits below the shelf, so it needs a little light of its own
  const shelfLight = new THREE.PointLight('#ffd08a', 0, 9, 1.4)
  shelfLight.position.set(1.4, 8.2, 3.2)
  scene.add(shelfLight)

  // ---------- resume ----------
  const letter = buildLetter(scene)
  animated.letter = letter

  // ---------- the rest of the room ----------
  const bedroom = buildBedroom(scene)
  animated.bedroom = bedroom

  spot.shadow.autoUpdate = false
  const lights = {
    lamp(v) {
      wash.forEach(l => (l.intensity = 10 * v))
      cool.intensity = 5 * v
      spot.intensity = 85 * v
      glow.material.opacity = v
      wrapMat.color.setScalar(0.1 + 0.95 * v)
      glowLight.intensity = 1.5 + 9 * (1 - v)
      mouseLight.intensity = 0.7 + 1.6 * (1 - v)
      ambient.intensity = 0.3 + 0.35 * v
      shelfLight.intensity = 16 * v
      bedroom.level(v)
    },
    shadowsDirty: () => (spot.shadow.needsUpdate = true)
  }

  return { animated, prints, main, side, lights, sign, pad, knightSpot, lap, lap2, wrap, bottle, watch, mouse, led, mouseLight, buds, letter, books }
}
