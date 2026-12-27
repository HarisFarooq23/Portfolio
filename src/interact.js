// Clickable things in the room. Each target is an object (or a fixed box) with a label
// and an action. Everything here is also reachable through the nav and the text links.
import * as THREE from 'three'

export function buildInteract({ camera, room, yard, hall, current, go, goBook, flicker, onPoke }) {
  const tip = document.createElement('div')
  tip.className = 'tip'
  tip.ariaHidden = 'true'
  document.body.append(tip)

  const targets = []
  const add = (where, object, label, act) => targets.push({ where, object, label, act, box: new THREE.Box3() })
  const open = url => window.open(url, '_blank', 'noopener')

  // a little squash and stretch, for things that are just fun to press
  const pokes = new Map()
  const poke = o => {
    if (!pokes.has(o)) pokes.set(o, { base: o.scale.y, t: 0 })
    pokes.get(o).t = performance.now()
  }

  const here = name => current().s.name === name
  const spins = new Map()
  const spin = o => spins.set(o, { t: performance.now(), base: o.rotation.y })

  // two short beeps, made on the spot
  let audio
  const ring = (notes, type, loud) => {
    audio ||= new AudioContext()
    ;[0, 0.16].forEach(wait => notes.forEach(f => {
      const o = audio.createOscillator()
      const v = audio.createGain()
      const at = audio.currentTime + wait
      o.type = type
      o.frequency.value = f
      v.gain.setValueAtTime(loud, at)
      v.gain.exponentialRampToValueAtTime(0.0001, at + 0.14)
      o.connect(v).connect(audio.destination)
      o.start(at)
      o.stop(at + 0.14)
    }))
  }
  // ---------- on the way in ----------
  add('yard', yard.entrance, () => 'Come in', () => go('#room105'))
  add('yard', yard.bike, () => 'Beep', () => { ring([392, 494], 'square', 0.03); poke(yard.bike) })
  yard.bushes.forEach(b => add('yard', b, () => 'Poke', () => poke(b)))
  yard.trees.forEach(t => add('yard', t, () => 'Shake', () => poke(t)))
  add('hall', hall.door, () => 'Come in', () => go('#room105'))
  hall.shoes.forEach(s => add('hall', s, () => 'Poke', () => poke(s)))
  add('hall', hall.tub, () => 'Poke', () => poke(hall.tub))

  // ---------- the room ----------
  const { bedroom } = room.animated
  add('in', bedroom.fan, () => 'Speed it up', bedroom.push)
  add('in', bedroom.lamp, () => 'It never goes off', flicker)
  add('in', bedroom.chair, () => 'Spin', () => spin(bedroom.chair))
  add('in', bedroom.books, () => 'Where I studied', () => (here('shelf') ? poke(bedroom.books) : go('#studies')))
  ;['jersey', 'jersey2', 'curtain', 'pillow', 'duvet', 'ball'].forEach(n => add('in', bedroom[n], () => 'Poke', () => poke(bedroom[n])))

  // ---------- desk ----------
  const laptop = () => {
    const { s, p } = current()
    if (!s.screen) return { label: 'See my projects', act: () => go('#projects') }
    if (s.name === 'night') return { label: 'Play Mir Sultan', act: () => open('https://playmirsultan.vercel.app') }
    const a = s.copy.querySelector('.links a')
    return { label: `Open ${s.copy.querySelector('h2').getAttribute('aria-label').replace(/\.$/, '')}`, act: () => open(a.href) }
  }
  add('in', room.lap, () => laptop().label, () => laptop().act())
  add('in', room.lap2, () => 'Poke', () => poke(room.lap2))
  add('in', room.wrap, () => 'It never goes off', flicker)
  room.prints.forEach(({ mesh }) => add('in', mesh, () => (here('wall') ? 'Poke' : 'See the wall'), () => (here('wall') ? poke(mesh) : go('#chess'))))
  add('in', room.knightSpot, () => (here('wall') ? 'Poke' : 'See the wall'), () => (here('wall') ? poke(room.knightSpot) : go('#chess')))
  add('in', room.sign, () => 'GIKI Chess Club', () => (here('sign') ? poke(room.animated.kingObject) : go('#club')))
  add('in', room.animated.kingObject, () => (here('sign') ? 'Poke the king' : 'GIKI Chess Club'), () => (here('sign') || here('night') ? poke(room.animated.kingObject) : go('#club')))
  add('in', room.pad, () => 'What I work with', () => go('#skills'))
  add('in', room.letter.mesh, () => (here('paper') ? 'Open the PDF' : 'My resume'), () => (here('paper') ? open('/Haris_Farooq_Resume.pdf') : go('#resume')))
  const { books } = room
  books.list.forEach(({ b, wrapper }, i) => add('in', wrapper,
    () => (!here('books') ? 'Books I love' : books.active() !== i ? b.title : books.isOpen(i) ? 'Close it' : 'Open it'),
    () => (!here('books') ? go('#books') : books.active() !== i ? goBook(i) : books.toggle(i))))
  add('in', room.bottle, () => 'Poke', () => poke(room.bottle))
  add('in', room.buds, () => 'Poke', () => poke(room.buds))
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' })
  add('in', room.watch, () => `${time.format(new Date())} in Topi`, () => poke(room.watch))
  const colours = ['#35e6ff', '#ff5fa2', '#7dff6a', '#ffbe35', '#a58bff']
  let colour = 0
  add('in', room.mouse, () => 'Change its colour', () => {
    colour = (colour + 1) % colours.length
    room.led.color.set(colours[colour])
    room.mouseLight.color.set(colours[colour])
    poke(room.mouse)
  })

  // ---------- picking ----------
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const point = new THREE.Vector3()
  const mouse = { x: 0, y: 0, over: false, dirty: false }
  function pick(x, y) {
    ndc.set((x / innerWidth) * 2 - 1, 1 - (y / camera.userData.height) * 2)
    ray.setFromCamera(ndc, camera)
    const where = current().where
    let best = null
    let near = Infinity
    for (const t of targets) {
      if (t.where !== where || !t.object.isBox3 && !t.object.visible) continue
      if (t.object.isBox3) t.box.copy(t.object)
      else t.box.setFromObject(t.object)
      if (!ray.ray.intersectBox(t.box, point)) continue
      const d = point.distanceTo(ray.ray.origin)
      if (d < near) {
        near = d
        best = t
      }
    }
    return best
  }
  // links, buttons and text stay in charge of their own space
  const onRoom = e => e.target instanceof Element && !e.target.closest('a, button, .nav, .copy > *')

  function show(t) {
    document.documentElement.classList.toggle('can-click', !!t)
    tip.classList.toggle('on', !!t)
    if (!t) return
    tip.textContent = t.label()
    const half = tip.offsetWidth / 2 + 10
    const x = Math.min(innerWidth - half, Math.max(half, mouse.x))
    tip.style.transform = `translate(${x}px, ${mouse.y < 110 ? mouse.y + 30 : mouse.y - 48}px) translateX(-50%)`
  }
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return
    Object.assign(mouse, { x: e.clientX, y: e.clientY, over: onRoom(e), dirty: true })
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => Object.assign(mouse, { over: false, dirty: true }))
  let hide = 0
  addEventListener('click', e => {
    if (!onRoom(e) || String(getSelection())) return
    const t = pick(e.clientX, e.clientY)
    if (!t) return
    Object.assign(mouse, { x: e.clientX, y: e.clientY })
    if (e.pointerType === 'touch') {
      show(t)
      clearTimeout(hide)
      hide = setTimeout(() => show(null), 1100)
    }
    t.act()
    mouse.dirty = e.pointerType !== 'touch'
  })

  let last = 0
  return {
    pick,
    // moving: the camera moved, so what is under a still pointer may have changed
    update(ms, moving) {
      if (mouse.dirty || (moving && mouse.over && ms - last > 90)) {
        last = ms
        mouse.dirty = false
        show(mouse.over ? pick(mouse.x, mouse.y) : null)
      }
      for (const [o, k] of spins) {
        const t = Math.min(1, (ms - k.t) / 1800)
        o.rotation.y = k.base + (1 - Math.pow(1 - t, 3)) * Math.PI * 4
        onPoke()
        if (t >= 1) spins.delete(o)
      }
      for (const [o, k] of pokes) {
        const t = (ms - k.t) / 600
        const f = t < 1 ? 1 - Math.sin(t * Math.PI * 3) * 0.2 * (1 - t) : 1
        o.scale.y = k.base * f
        onPoke()
        if (t >= 1) pokes.delete(o)
      }
    }
  }
}
