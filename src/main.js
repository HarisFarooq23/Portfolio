import '@fontsource-variable/inter/wght.css'
import '@fontsource/gochi-hand/400.css'
import * as THREE from 'three'
import Lenis from 'lenis'
import { buildRoom } from './room.js'
import { buildYard } from './yard.js'
import { buildHall, WELL } from './hall.js'
import { span, lerp } from './kit.js'
import { PAPER as LETTER } from './letter.js'
import { BOOKS as TITLES } from './books.js'
import { MAIN, W, H, loadPages } from './screens.js'
import { buildSharp } from './sharp.js'
import { bakeSurfaces, finishBakes, layOut, phone } from './surface.js'
import { buildPipe, surroundings, noSurroundings, SPIN } from './render.js'
import { splitCopy } from './text.js'
import { buildNav } from './nav.js'
import { buildInteract } from './interact.js'
import resumePage from './resume.webp'

const FOV = 35
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const touch = matchMedia('(pointer: coarse)')
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const c01 = v => Math.min(1, Math.max(0, v))
const ease = t => t * t * (3 - 2 * t)

const loader = window.loader
const WARM = 5 // a layer used only while loading
// let the preloader draw between the heavy steps
const breathe = () => new Promise(r => setTimeout(r, 24))

async function start() {
  const nav = buildNav(calm)
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('room'), antialias: false, powerPreference: 'high-performance' })
  } catch {
    loader.drop()
    document.documentElement.classList.add('no-3d')
    return
  }
  // the copy is pinned and revealed by scroll from here on
  const texts = [...document.querySelectorAll('section[data-shot]')].map(splitCopy)
  document.documentElement.classList.add('live')

  // canvas textures need the fonts first, but a slow font must not block the page
  await Promise.race([
    Promise.all(['400 30px "Inter Variable"', '900 60px "Inter Variable"', '60px "Gochi Hand"'].map(f => document.fonts.load(f))).catch(() => {}),
    new Promise(r => setTimeout(r, 2500))
  ])

  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  // tone mapping happens once, at the end of the frame, in render.js
  renderer.toneMapping = THREE.NoToneMapping
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  bakeSurfaces(renderer)
  renderer.setClearColor('#0a0705')
  // three places, each with its own lights: the hostel front, the stairs, the room
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 260)
  loader.to(0.12)
  await breathe()
  const yard = buildYard(renderer)
  loader.to(0.24)
  await breathe()
  const hall = buildHall()
  loader.to(0.34)
  await breathe()
  const room = buildRoom(scene)
  const { bedroom, books, letter } = room.animated
  ;[yard.scene, hall.scene, scene].forEach(layOut)
  scene.traverse(o => { if (o.isLight) o.layers.enable(SPIN) })
  loader.to(0.5)
  await breathe()

  // ---------- shots: what to frame, from which direction, and how large it is ----------
  const at = o => o.getWorldPosition(V())
  const facing = (o, tilt = V(0, 0, 0)) => V(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())).add(tilt)
  const SHOTS = {
    yard: { t: V(0, 8.2, 0), d: V(0, -0.165, 1), w: 15.5, h: 20.6, centre: true },
    climb: { centre: true, fov: [60, 76] },
    room: { centre: true, fov: [56, 80] },
    desk: { t: V(0, 2.0, -1), d: V(0.2, 0.2, 1), w: 12.6, h: 8, max: 16.5, pan: [-2.3, 2.6, 0] },
    screen: { t: at(room.main.mesh), d: facing(room.main.mesh, V(0.04, 0.02, 0)), w: 2.75, h: 2.2 },
    sign: { t: V(3.5, 1.5, -1.6), d: V(-0.08, 0.15, 1), w: 4.7, h: 4.9 },
    pad: { t: at(room.pad).add(V(0.12, 0.1, 0)), d: V(0.2, 1.15, 0.75), w: 2.0, h: 2.1 },
    books: { t: V(2.05, 7.15, 0), d: V(0.02, -0.05, 1), w: 5.4, h: 3.5 },
    shelf: { t: V(20, 1.25, 13.5), d: V(-1, 0.2, -0.16), w: 5.4, h: 4.6 },
    night: { t: V(0.3, 1.5, -0.4), d: V(0.32, 0.17, 1), w: 6.4, h: 4.8, max: 15 },
    drawer: { t: V(3.85, -1.55, 3.9), d: V(-0.2, 1.7, 1), w: 4.3, h: 4 },
    paper: { t: letter.UP.clone(), d: V(0, 0, 1), w: LETTER.w * 1.12, h: LETTER.h * 1.1, read: true }
  }
  const page = new THREE.TextureLoader().loadAsync(resumePage).then(map => {
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    if (phone) {
      const c = document.createElement('canvas')
      c.width = 1200
      c.height = Math.round((1200 * map.image.height) / map.image.width)
      const x = c.getContext('2d')
      x.imageSmoothingQuality = 'high'
      x.drawImage(map.image, 0, 0, c.width, c.height)
      map.image = c
    }
    letter.front(map)
    renderer.initTexture(map) // upload now, not when the letter first opens
  }).catch(() => {})
  const pages = loadPages()
  Object.values(SHOTS).forEach(s => s.d?.normalize())

  const sections = [...document.querySelectorAll('section[data-shot]')].map(el => ({
    el,
    copy: el.querySelector('.copy'),
    shot: SHOTS[el.dataset.shot],
    name: el.dataset.shot,
    screen: el.dataset.screen,
    right: el.dataset.sideText === 'right',
    pos: V(0, 0, 0)
  }))
  const scrim = document.querySelector('.scrim')
  const veil = document.querySelector('.veil')

  let portrait = false
  let vw = 0
  let vh = 0
  let pageH = 0
  let quality = 1
  const pipe = buildPipe(renderer)
  function resolution() {
    // the canvas always has the screen's own pixels, up to about 1440p
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt((vw < 800 ? 2.2e6 : 3.8e6) / (vw * vh)))
    renderer.setPixelRatio(dpr)
    renderer.setSize(vw, vh, false)
    pipe.size(vw * dpr, vh * dpr)
  }
  // drop resolution in small steps if this machine can't hold about 40 fps
  let slow = 0
  let stirred = 0 // frames left to draw after something was clicked
  function watchSpeed(gap) {
    if (gap > 0.2) return // tab was in the background
    slow = gap > 0.026 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 40 && quality > 0.5) {
      quality -= 0.1
      slow = 0
      pipe.setQuality(quality)
    }
  }
  function layout() {
    const canvas = renderer.domElement
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    // on touch, not innerHeight: that changes whenever the address bar slides away, which would
    // make the camera jump in the middle of a swipe
    pageH = touch.matches ? sections[0].el.offsetHeight / (1 + parseFloat(sections[0].el.style.getPropertyValue('--len')) / 100) : innerHeight
    if (w !== vw || h !== vh) {
      vw = w
      vh = h
      resolution()
      camera.aspect = w / h
      camera.userData.height = h
    }
    portrait = w <= h
    const k = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 2
    const aw = portrait ? 0.94 : 0.56
    const ah = portrait ? 0.5 : 0.9
    for (const s of sections) {
      s.top = s.el.offsetTop
      s.hold = Math.max(1, s.el.offsetHeight - pageH)
      s.fov = s.shot.fov ? s.shot.fov[portrait ? 1 : 0] : FOV
      s.ox = s.oy = 0
      if (!s.shot.d) continue
      const { t, d, w: sw, h: sh, max = 99 } = s.shot
      const dist = Math.min(max, Math.max(sh / (k * ah), sw / (k * camera.aspect * aw)))
      s.pos.copy(t).addScaledVector(d, dist)
      // how far the camera moves in to read the resume once it is open
      if (s.shot.read) s.near = dist - (sw * (portrait ? 0.92 : 0.84)) / (k * camera.aspect * aw)
      if (s.shot.centre) {
        s.pos.y = 2.3 // eye height on the road, however far back a tall screen has to stand
        continue
      }
      s.ox = portrait ? 0 : s.right ? 0.2 : -0.2
      s.oy = portrait ? 0.21 : 0
    }
  }

  // ---------- timeline ----------
  const state = { i: 0, p: 0, k: 0 }
  function locate(y) {
    let i = 0
    while (i < sections.length - 1 && y >= sections[i + 1].top) i++
    const s = sections[i]
    state.i = i
    state.p = c01((y - s.top) / s.hold)
    state.k = i < sections.length - 1 ? c01((y - s.top - s.hold) / (sections[i + 1].top - s.top - s.hold)) : 0
  }
  const indexOf = n => sections.findIndex(s => s.name === n)
  const [YARD, CLIMB, ROOM, DESK, SIGN, PAD, NIGHT, DRAWER, PAPER, BOOKS, SHELF] = ['yard', 'climb', 'room', 'desk', 'sign', 'pad', 'night', 'drawer', 'paper', 'books', 'shelf'].map(indexOf)
  // progress through one section, clamped before and after it
  const through = i => (state.i < i ? 0 : state.i > i ? 1 : state.p)

  // ---------- the way in ----------
  // up the middle of the stairs, over the rail and straight at the door
  function climb(p, pos, aim) {
    const up = span(p, 0, 0.66)
    const rise = 1 - Math.pow(1 - up, 1.7)
    const turn = (1 - ease(up)) * -1.3 * Math.PI
    const tilt = 0.95 * (1 - ease(span(up, 0.3, 1)))
    pos.set(lerp(WELL.x, -9.4, ease(span(p, 0.56, 1))), lerp(-25, 6.2, rise), WELL.z)
    aim.set(Math.cos(turn) * Math.cos(tilt), Math.sin(tilt) - 0.07 * ease(span(p, 0.6, 1)), Math.sin(turn) * Math.cos(tilt)).multiplyScalar(26).add(pos)
  }
  // standing in the doorway: look down the room, then left along the bed towards the desk
  function standing(p, pos, aim) {
    const e = ease(p)
    pos.set(lerp(-4.7, -3.6, e), 6.4, lerp(7.6, 8.4, e))
    aim.set(lerp(21, 12, e), lerp(3.1, 1.6, e), lerp(portrait ? 6 : 8.4, -2, e))
  }
  const doorP = () => {
    const { i, p, k } = state
    return i > CLIMB ? 1 : i < CLIMB ? 0 : 0.56 * ease(span(p, 0.62, 0.95)) + 0.44 * ease(span(k, 0, 0.7))
  }

  // tall screens can't fit the wide shots, so scrolling pans across them: [from x, to x, lift]
  const slide = V(0, 0, 0)
  const panned = (s, p) => {
    // once the resume has unfolded, move in and read down the page
    if (s.shot.read) return slide.set(0, LETTER.h * lerp(0, 0.27, ease(span(p, 0.5, 0.64))) - LETTER.h * 0.54 * ease(span(p, 0.66, 1)), 0)
    const pan = portrait && s.shot.pan
    return pan ? slide.set(pan[0] + (pan[1] - pan[0]) * ease(p), pan[2], 0) : slide.set(0, 0, 0)
  }
  // the light can be teased but never stays off
  let teased = -9
  const FLICKER = [0, 0, 0.5, 0.04, 0.04, 0.8, 0.1, 1, 0.5]
  const lampLevel = t => FLICKER[Math.floor((t - teased) / 0.09)] ?? 1
  const flicker = () => (teased = performance.now() / 1000)
  const pos = V(0, 0, 0)
  const shift = V(0, 0, 0)
  const drift = V(0, 0, 0)
  const aim = V(0, 0, 0)
  const posB = V(0, 0, 0)
  const aimB = V(0, 0, 0)
  const WAY_IN = [V(0, 1.7, 1.2), V(0, 1.6, -8)]
  sections[ROOM].aim = V(0, 0, 0)
  standing(0, sections[ROOM].pos, sections[ROOM].aim)
  let lastScreen = 0
  let lastPrint = -1
  let lastOut = ''
  let clock = 0
  let shadowKey = ''
  let lastView = null
  const sharp = buildSharp({ screen: room.main, letter })
  const LOOKS = {
    yard: { ao: 0.7, exposure: 0.86, bloom: 0.5, clear: '#7d5468' },
    hall: { ao: 2.2, exposure: 0.85, bloom: 0.4, clear: '#0a0705' },
    room: { ao: 1.1, exposure: 0.78, bloom: 0.5, clear: '#0a0705' }
  }
  let drawn = ''
  let lastOwn = null

  function paint(target, fn, p, t) {
    target.ctx.setTransform(1, 0, 0, 1, 0, 0)
    target.ctx.globalAlpha = 1
    fn(target.ctx, W, H, p, t)
    target.map.needsUpdate = true
  }

  // the idle sway and the prints only move while you do, so a view at rest can be drawn properly
  function frame(t, still, gap) {
    if (!still) clock += gap
    const { i, p, k } = state
    const a = sections[i]
    const b = sections[Math.min(i + 1, sections.length - 1)]
    const e = calm.matches ? (k < 0.5 ? 0 : 1) : ease(k)

    if (i === YARD) {
      const w = calm.matches ? 0 : k
      pos.lerpVectors(a.pos, WAY_IN[0], ease(w) * 0.55 + w * 0.45)
      aim.lerpVectors(a.shot.t, WAY_IN[1], ease(span(w, 0, 0.7)))
      if (!calm.matches) pos.z -= p * 2.5 * (1 - w)
    } else if (i === CLIMB) {
      climb(calm.matches ? 1 : p, pos, aim)
      if (k) {
        standing(0, posB, aimB)
        pos.lerp(posB, e)
        aim.lerp(aimB, e)
      }
    } else {
      if (i === ROOM) standing(p, a.pos, a.aim)
      pos.lerpVectors(a.pos, b.pos, e)
      aim.lerpVectors(a.aim || a.shot.t, b.shot.t, e)
      shift.copy(panned(a, p)).multiplyScalar(1 - e).addScaledVector(panned(b, 0), e)
      if (a === b) shift.copy(panned(a, p))
      // keep drifting in slowly while a section is held, so the camera never stops dead
      if (!calm.matches && i > ROOM && !a.shot.read) pos.addScaledVector(drift.subVectors(a.shot.t, a.pos), 0.05 * p * (1 - e))
      pos.add(shift)
      if (a.shot.read) pos.z -= Math.max(0, a.near) * ease(span(p, 0.5, 0.64))
      aim.add(shift)
      if (a.shot !== b.shot && i > ROOM) {
        const far = a.pos.distanceTo(b.pos)
        pos.z += Math.sin(e * Math.PI) * Math.min(2.2, far * 0.35)
        // rise over the chair on the long walks across the room
        if (far > 12) {
          pos.y += Math.sin(e * Math.PI) * 2.4
          aim.y += Math.sin(e * Math.PI) * 4
        }
      }
      pos.z = Math.min(pos.z, 16.2)
    }
    if (!calm.matches) {
      const near = Math.min(0.09, pos.distanceTo(aim) * 0.006)
      pos.x += Math.sin(clock * 0.45) * near
      pos.y += Math.sin(clock * 0.6 + 1) * near * 0.7
    }
    camera.fov = a.fov + (b.fov - a.fov) * (i === YARD ? 0 : e)
    camera.position.copy(pos)
    camera.lookAt(aim)
    const ox = a.ox + (b.ox - a.ox) * e
    camera.setViewOffset(vw, vh, ox * vw, (a.oy + (b.oy - a.oy) * e) * vh, vw, vh)

    // which places are on screen
    const inYard = i === YARD
    const inHall = i === CLIMB
    const open = doorP()
    if (inYard) {
      yard.open(span(k, 0.35, 0.8))
      if (!calm.matches) yard.live(t)
    }
    if (inHall) hall.open(open)
    const inRoom = i > CLIMB || (inHall && open > 0.0005)
    if (inRoom) {
      room.lights.lamp(lampLevel(t))
      if (!calm.matches) bedroom.live(gap)
      bedroom.shut.visible = i > CLIMB
    }
    // stepping out of the daylight and into the stairwell
    const dim = calm.matches ? 0 : inYard ? span(k, 0.84, 1) : inHall ? 1 - span(p, 0, 0.07) : 0
    veil.style.opacity = dim.toFixed(3)
    const knightP = ease(c01(through(SIGN) * 1.7))
    room.animated.knight.scale.z = 0.01 + knightP * 1.7
    const kingP = through(SIGN)
    room.animated.king(kingP)
    // the drawer slides open, the letter rises out of it on the way to the last section, then opens
    const pulled = i === NIGHT ? span(k, 0.72, 1) * 0.12 : i === DRAWER ? lerp(0.12, 1, ease(span(p, 0, 0.75))) : i === PAPER ? 1 : 0
    const out = calm.matches ? Math.round(pulled) : pulled
    const lift = i === DRAWER ? span(k, 0.02, 0.95) : i === PAPER ? 1 : 0
    bedroom.pull(out)
    if (out.toFixed(3) !== lastOut) {
      lastOut = out.toFixed(3)
      room.lights.shadowsDirty()
      bedroom.shadowsDirty()
    }
    letter.update(out, calm.matches ? Math.round(lift) : lift, i === PAPER ? (calm.matches ? 1 : span(p, 0.02, 0.5)) : 0)
    if (books.update(through(BOOKS), calm.matches ? 9 : gap)) {
      room.lights.shadowsDirty()
      stirred = 3
    }
    const pads = through(PAD)
    const flips = span(pads, 0.26, 0.42) + span(pads, 0.6, 0.76)
    room.animated.pages.forEach((g, n) => (g.rotation.x = n < 2 ? -ease(c01(flips - n)) * 2.9 : 0))

    const key = [knightP.toFixed(3), kingP.toFixed(3), flips.toFixed(2)].join()
    if (key !== shadowKey) {
      shadowKey = key
      room.lights.shadowsDirty()
    }

    // screens: whichever section owns the camera decides what is running
    const own = e > 0.5 ? b : a
    const ownP = own === a ? p : 0
    const program = own.screen || 'code'
    // the main laptop dims once the story has moved on to the rest of the desk
    room.main.mat.color.setScalar(own.screen || i <= DESK ? 1 : 0.22)
    const follows = own.screen ? ownP.toFixed(3) : ''
    const now = program + follows
    // Sending a repainted screen to the GPU is the costliest thing in a frame. So: at most
    // 20 a second while its content follows the scroll, and otherwise not at all.
    const wait = now !== drawn ? 1 / 20 : Infinity
    const repaint = inRoom && (own !== lastOwn || t - lastScreen > wait)
    if (repaint) {
      lastOwn = own
      drawn = now
      lastScreen = t
      paint(room.main, MAIN[program], ownP, calm.matches ? 0 : clock)
    }

    // the prints move like stop-motion, one print at a time
    const step = Math.floor(clock * 8)
    if (!calm.matches && !still && !repaint && step !== lastPrint && i === DESK) {
      lastPrint = step
      room.prints[step % room.prints.length].draw(step)
    }

    document.documentElement.classList.toggle('reading', i === PAPER && p > 0.5)

    const right = (a.right ? 1 : 0) + ((b.right ? 1 : 0) - (a.right ? 1 : 0)) * e
    scrim.style.setProperty('--r', right.toFixed(3))
    // the shade stops short of anything there is to read
    const ends = s => (s.name === 'screen' ? 45 : s.name === 'paper' ? 41 : 55)
    scrim.style.setProperty('--end', `${(ends(a) + (ends(b) - ends(a)) * e).toFixed(1)}%`)
    scrim.style.setProperty('--l', (1 - right).toFixed(3))
    // the way in stays clear: the shade behind the text starts at the desk
    const shadeA = i > ROOM ? 1 : 0
    const shadeB = i >= ROOM ? 1 : 0
    scrim.style.opacity = (shadeA + (shadeB - shadeA) * e).toFixed(3)
    camera.updateProjectionMatrix()
    // one flat mirror at a time: the corridor floor, the desk or the dresser's mirror
    const at = n => (inHall ? hall : n === SHELF ? bedroom : n > ROOM ? room : null)
    const glass = at(e > 0.5 ? Math.min(i + 1, sections.length - 1) : i)?.reflect
    const both = i > ROOM && at(i) === at(Math.min(i + 1, sections.length - 1))
    ;[hall, bedroom, room].forEach(({ reflect: r }) => (r.mat.userData.u.reflectK.value = r !== glass ? 0 : both || inHall ? 1 : ease(Math.abs(e * 2 - 1))))
    const view = inYard
      ? { ...LOOKS.yard, scenes: [yard.scene], lamps: yard.lamps, over: calm.matches ? null : yard.air }
      : inHall
        ? { ...LOOKS.hall, scenes: inRoom ? [hall.scene, scene] : [hall.scene], spin: inRoom ? bedroom.rotor : null, lamps: [...hall.lamps, ...(inRoom ? room.lamps : [])], reflect: glass }
        : { ...LOOKS.room, scenes: [scene], spin: bedroom.rotor, lamps: room.lamps, reflect: glass, sharp: i >= DESK ? sharp : null }
    lastView = view
    if (still && !repaint) pipe.hold(view, camera, gap)
    else pipe.move(view, camera)
    return repaint
  }

  // Text and camera share one smoothed scroll position. Text builds up just before a section starts and is complete soon after.
  let born = Infinity // the opening words wait for the preloader
  function revealCopy(y, ms) {
    born ||= ms
    sections.forEach((s, n) => {
      const d = (y - s.top) / pageH
      const enter = n ? c01((d + 0.42) / 0.54) : c01((ms - born) / 1500) || 0
      const leave = n === sections.length - 1 ? 0 : c01((d - s.hold / pageH) / 0.34)
      texts[n](enter, leave, calm.matches)
    })
  }

  let smooth = scrollY
  let before = performance.now()
  layout()
  // Draw everything once, unseen, so that every texture and shader is ready and nothing
  // stutters later. In small steps, so the preloader keeps moving. The first drawing of each
  // place is from its middle and in every direction: that becomes the light bouncing round it.
  const places = [
    [yard.scene, 0.8, V(0, 3, 14), [], LOOKS.yard],
    [hall.scene, 0.86, V(-13, 4, 7.5), [], LOOKS.hall],
    [scene, 0.96, V(5, 3.2, 6), [bedroom.lamp], LOOKS.room]
  ]
  room.lights.lamp(1)
  // compile every shader side by side; the windows keep coming on meanwhile
  let share = 0.5
  const creep = setInterval(() => loader.to((share = Math.min(0.76, share + 0.011))), 110)
  const dark = noSurroundings(renderer)
  renderer.setRenderTarget(pipe.targets.fast)
  const compiled = places.map(([place]) => {
    place.environment = dark
    return Promise.race([renderer.compileAsync(place, camera).catch(() => {}), new Promise(r => setTimeout(r, 15000))])
  })
  renderer.setRenderTarget(null)
  await finishBakes(renderer, breathe)
  await Promise.all(compiled)
  clearInterval(creep)
  for (const [place, done, middle, hide, { clear }] of places) {
    const hidden = []
    const maps = new Set()
    const kinds = new Map() // one mesh for each material
    const lamps = []
    renderer.setClearColor(clear, 1)
    place.traverse(o => {
      if (o.isLight) lamps.push(o)
      if (o.isMesh) {
        o.frustumCulled = false
        kinds.set(o.material, o)
      }
      if (!o.visible) hidden.push(o)
      if (o.material?.map) maps.add(o.material.map)
    })
    let n = 0
    for (const m of maps) {
      renderer.initTexture(m)
      if (++n % 2 === 0) await breathe()
    }
    camera.position.copy(sections[DESK].pos)
    camera.lookAt(SHOTS.desk.t)
    camera.updateMatrixWorld()
    // a few materials at a time first, since the card takes longest over each one's first use
    const some = camera.clone()
    some.layers.set(WARM)
    lamps.forEach(l => l.layers.enable(WARM))
    const each = [...kinds.values()]
    const show = () => hidden.forEach(o => (o.visible = true))
    const hideAgain = () => hidden.forEach(o => (o.visible = false))
    for (let k = 0; k < each.length; k += 7) {
      const few = each.slice(k, k + 7)
      show()
      few.forEach(o => o.layers.enable(WARM))
      renderer.setRenderTarget(pipe.targets.fast)
      renderer.render(place, some)
      renderer.setRenderTarget(null)
      few.forEach(o => o.layers.disable(WARM))
      hideAgain()
      await breathe()
    }
    lamps.forEach(l => { if (l.shadow) l.shadow.needsUpdate = true })
    await surroundings(renderer, place, middle, hide, breathe)
    show()
    renderer.setRenderTarget(pipe.targets.fast)
    renderer.render(place, camera)
    renderer.setRenderTarget(null)
    place.traverse(o => { if (o.isMesh) o.frustumCulled = true })
    hideAgain()
    loader.to(done)
    await breathe()
  }
  await Promise.all([page, pages])
  letter.textures.forEach(u => renderer.initTexture(u.value))
  // time a few real frames, then pick the resolution this machine can draw at 60 fps
  const gl = renderer.getContext()
  const pixel = new Uint8Array(4)
  const times = Array.from({ length: 6 }, () => {
    const from = performance.now()
    pipe.move({ ...LOOKS.room, scenes: [scene], reflect: room.reflect, sharp }, camera)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    return performance.now() - from
  }).sort((a, b) => a - b)
  quality = Math.min(1, Math.max(0.55, Math.sqrt(20 / times[2])))
  pipe.setQuality(quality)
  // eased wheel scrolling; touch keeps the phone's own momentum
  const lenis = calm.matches ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, autoRaf: false })
  if (lenis) nav.setTravel((top, now) => {
    if (now) return lenis.scrollTo(top, { immediate: true })
    const screens = Math.abs(top - scrollY) / pageH
    lenis.scrollTo(top, { duration: Math.min(3.2, 1.1 + screens * 0.12), easing: v => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2) })
  })
  const interact = buildInteract({
    camera, room, yard, hall, flicker,
    go: nav.go,
    // scroll to where this book faces you
    goBook: n => nav.to(sections[BOOKS].top + sections[BOOKS].hold * ((n + 0.5) / TITLES.length)),
    onPoke: () => { stirred = 3; [room.lights, bedroom, yard, hall].forEach(l => l.shadowsDirty()) },
    current: () => {
      const { i, p, k } = state
      const n = k > 0.5 ? i + 1 : i
      return { s: sections[n], p: n === i ? p : 0, where: i === YARD ? 'yard' : i === CLIMB && k < 0.6 ? 'hall' : 'in' }
    }
  })
  const readButton = document.querySelector('.read')
  readButton.addEventListener('click', () => books.toggle(books.active()))
  let shown = -1
  let rest = 0 // frames since anything last moved
  function tick(ms) {
    lenis?.raf(ms)
    const dt = Math.min(0.1, (ms - before) / 1000)
    if (rest < 3) watchSpeed((ms - before) / 1000)
    before = ms
    const y = scrollY
    let step = (y - smooth) * (1 - Math.exp(-dt * 11))
    // a hard flick on a phone glides through the place instead of leaping across it
    if (touch.matches && lenis?.isScrolling !== 'smooth') {
      const most = (pageH * 1.6 + Math.abs(y - smooth) * 0.8) * dt
      step = Math.min(most, Math.max(-most, step))
    }
    smooth = calm.matches || Math.abs(y - smooth) < 0.3 ? y : smooth + step
    locate(smooth)
    revealCopy(smooth, ms)
    nav.update(smooth)
    rest = smooth !== shown || stirred > 0 || ms / 1000 - teased < 1 ? 0 : rest + 1
    stirred--
    if (frame(ms / 1000, rest > 3, dt)) rest = 0
    interact.update(ms, smooth !== shown)
    const say = books.isOpen(books.active()) ? 'Close the book' : 'Open the book'
    if (readButton.textContent !== say) readButton.textContent = say
    shown = smooth
  }
  lenis?.stop()
  // the first real frames happen behind the preloader, then nothing is drawn until it lifts,
  // so that it can fill its bar and fade without competing for the graphics card
  for (let n = 0; n < 5; n++) {
    tick(performance.now())
    await breathe()
  }
  loader.end().then(() => {
    born = 0
    before = performance.now()
    lenis?.start()
    renderer.setAnimationLoop(tick)
  })
  const fit = () => { layout(); stirred = 3 }
  // The graphics card took everything back. In view: carry on as the plain page, in the same
  // place. In the background, as phones do: load again on return.
  renderer.domElement.addEventListener('webglcontextlost', () => {
    renderer.setAnimationLoop(null)
    if (document.hidden) return document.addEventListener('visibilitychange', () => location.reload(), { once: true })
    lenis?.destroy()
    const { el } = sections[state.i]
    document.documentElement.classList.remove('live', 'reading')
    document.documentElement.classList.add('no-3d')
    el.scrollIntoView()
  })
  new ResizeObserver(fit).observe(document.body)
  addEventListener('resize', fit)
  if (import.meta.env.DEV) window.__room = { settled: () => pipe.settle(lastView, camera), pipe, LOOKS, renderer, scene, yard, hall, bedroom, camera, room, sections, state, SHOTS, layout, lenis, tick, quality: () => quality, pick: interact.pick, settle: () => (smooth = scrollY) }
}

start().catch(e => {
  // something broke while loading: the plain page is better than an endless preloader
  loader.drop()
  document.documentElement.classList.remove('live')
  document.documentElement.classList.add('no-3d')
  throw e
})
