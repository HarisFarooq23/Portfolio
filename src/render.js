// How a frame is made.
//   moving: HDR image with 4x multisampling at whatever size this machine can hold, plus
//           ambient occlusion, bloom, ACES filmic tone mapping and a light sharpen.
//   spin:   the ceiling fan never stops, so it is drawn apart from the rest (layer SPIN) and
//           laid into the finished picture wherever nothing stands in front of it.
//   still:  the same view is drawn again and again at full screen resolution, each time with
//           the camera nudged by part of a pixel and the lamps moved within their own size.
//           The average has clean edges and real soft shadows. It is drawn in strips, so a
//           scroll never has to wait for it, and once it is done nothing is drawn at all.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { shared } from './surface.js'

const SAMPLES = 16
export const SPIN = 2
const SHOW = 3 // samples needed before the still image starts to fade in
const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const halton = (i, b) => {
  let f = 1
  let r = 0
  for (; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b)
  return r
}
const pass = (fragmentShader, uniforms, o = {}) => new FullScreenQuad(new THREE.ShaderMaterial({
  vertexShader: FULL, fragmentShader: `precision highp float; varying vec2 vUv;\n${fragmentShader}`, uniforms,
  depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, ...o
}))

const AO = `
uniform sampler2D tDepth; uniform mat4 P; uniform mat4 invP; uniform vec2 size; uniform float radius; uniform float turn;
vec3 at(vec2 uv) { vec4 p = invP * vec4(vec3(uv, textureLod(tDepth, uv, 0.).r) * 2. - 1., 1.); return p.xyz / p.w; }
void main() {
  float d = textureLod(tDepth, vUv, 0.).r;
  vec3 p = at(vUv);
  if (d > .99999) { gl_FragColor = vec4(1., -p.z, 0., 1.); return; }
  vec2 e = 1. / size;
  vec3 l = p - at(vUv - vec2(e.x, 0.)), r = at(vUv + vec2(e.x, 0.)) - p, b = p - at(vUv - vec2(0., e.y)), t = at(vUv + vec2(0., e.y)) - p;
  vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
  float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + turn) * 6.2832;
  float reach = min(.22, radius * P[1][1] * .5 / -p.z);
  float sum = 0.;
  for (int i = 0; i < 10; i++) {
    float a = spin + float(i) * 2.39996, q = (float(i) + .5) / 10.;
    vec2 o = vec2(cos(a) * size.y / size.x, sin(a)) * q * reach;
    vec3 v = at(vUv + o) - p;
    float vv = dot(v, v), f = max(0., 1. - vv / (radius * radius));
    sum += f * f * max(0., dot(v, n) - .012 * -p.z * .12) / (sqrt(vv) + 1e-4);
  }
  gl_FragColor = vec4(clamp(1. - sum * .34, 0., 1.), -p.z, 0., 1.);
}`
const BLUR = `
uniform sampler2D tAo; uniform vec2 dir;
void main() {
  vec2 c = textureLod(tAo, vUv, 0.).rg; float s = c.r, w = 1.;
  for (int i = -3; i <= 3; i++) { if (i == 0) continue;
    vec2 q = textureLod(tAo, vUv + dir * float(i), 0.).rg;
    float k = (1. - abs(float(i)) * .2) * max(0., 1. - abs(q.g - c.g) / (c.g * .012 + .02)); s += q.r * k; w += k; }
  gl_FragColor = vec4(s / w, c.g, 0., 1.);
}`
// crevices lose most of their bounced light but keep some colour; lit areas lose less
const SHADE = `
vec3 shade(vec4 c, float ao) {
  float k = mix(ao, 1., smoothstep(.5, 3., dot(c.rgb, vec3(.3333))) * .7);
  k = mix(1., k, step(.5, c.a));
  return c.rgb * mix(vec3(k), vec3(k, k * k * .15 + k * .85, k * k * .3 + k * .7), .6);
}`
const ADD = `
uniform sampler2D tColor; uniform sampler2D tAo; uniform float share; ${SHADE}
void main() { vec4 c = texture2D(tColor, vUv); gl_FragColor = vec4(min(shade(c, texture2D(tAo, vUv).r), vec3(24.)), min(c.a, 1.)) * share; }`
const FINAL = `
uniform sampler2D tFast; uniform sampler2D tAo; uniform sampler2D tStill; uniform sampler2D tBloom;
uniform sampler2D tSpin; uniform sampler2D tSpinDepth; uniform sampler2D tDepth; uniform float spin;
uniform float still; uniform float weight; uniform float exposure; uniform float bloom; uniform vec2 px; uniform float seed; ${SHADE}
vec3 aces(vec3 c) {
  const mat3 I = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777);
  const mat3 O = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602);
  c = I * (c * exposure / .6);
  c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
  return clamp(O * c, 0., 1.);
}
void main() {
  vec4 c = vec4(0.);
  if (still < 1.) {
    c = texture2D(tFast, vUv);
    vec3 a = texture2D(tFast, vUv + vec2(px.x, 0.)).rgb, b = texture2D(tFast, vUv - vec2(px.x, 0.)).rgb;
    vec3 d = texture2D(tFast, vUv + vec2(0., px.y)).rgb, e = texture2D(tFast, vUv - vec2(0., px.y)).rgb;
    vec3 lo = min(c.rgb, min(min(a, b), min(d, e))), hi = max(c.rgb, max(max(a, b), max(d, e)));
    c.rgb = clamp(c.rgb + (c.rgb * 4. - a - b - d - e) * .16, lo, hi);
    c.rgb = shade(c, texture2D(tAo, vUv).r);
  }
  if (still > 0.) c = mix(c, texture2D(tStill, vUv) / weight, still);
  if (spin > 0.) {
    vec4 f = texture2D(tSpin, vUv);
    if (f.a > 0. && textureLod(tSpinDepth, vUv, 0.).r <= textureLod(tDepth, vUv, 0.).r + .00001) c = vec4(c.rgb * (1. - f.a) + f.rgb, max(c.a, f.a));
  }
  vec3 g = textureLod(tBloom, vUv, 3.5).rgb * .35 + textureLod(tBloom, vUv, 5.).rgb * .35 + textureLod(tBloom, vUv, 6.2).rgb * .3;
  float keep = clamp(c.a, 0., 1.);
  vec3 film = aces(c.rgb + max(g - .7, vec3(0.)) * bloom);
  vec3 q = mix(c.rgb, film, keep);
  q = mix(q * 12.92, 1.055 * pow(max(q, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, q));
  vec2 v = vUv - .5;
  q *= 1. - dot(v, v) * .22 * keep;
  q += (fract(sin(dot(gl_FragCoord.xy + seed, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014 * keep;
  gl_FragColor = vec4(q, 1.);
}`

export function buildPipe(renderer) {
  const half = THREE.HalfFloatType
  const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: half, depthBuffer: false, ...o })
  const depth = () => new THREE.DepthTexture(4, 4, THREE.UnsignedIntType)
  const fast = target({ depthBuffer: true, samples: 4, depthTexture: depth(), generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const spin = target({ depthBuffer: true, samples: 4, depthTexture: depth() })
  const slow = target({ depthBuffer: true, depthTexture: depth() })
  const sum = target()
  const aoFast = [target({ format: THREE.RGFormat }), target({ format: THREE.RGFormat })]
  const aoSlow = [target({ format: THREE.RGFormat }), target({ format: THREE.RGFormat })]
  const mirror = target({ depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  black.needsUpdate = true
  shared.reflectMap.value = black

  const ao = pass(AO, { tDepth: { value: null }, P: { value: null }, invP: { value: null }, size: { value: new THREE.Vector2() }, radius: { value: 1 }, turn: { value: 0 } })
  const blur = pass(BLUR, { tAo: { value: null }, dir: { value: new THREE.Vector2() } })
  const add = pass(ADD, { tColor: { value: slow.texture }, tAo: { value: aoSlow[0].texture }, share: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor })
  const end = pass(FINAL, {
    tFast: { value: fast.texture }, tAo: { value: aoFast[0].texture }, tStill: { value: sum.texture }, tBloom: { value: fast.texture },
    tSpin: { value: spin.texture }, tSpinDepth: { value: spin.depthTexture }, tDepth: { value: null }, spin: { value: 0 },
    still: { value: 0 }, weight: { value: 1 }, exposure: { value: 1 }, bloom: { value: 0.5 }, px: { value: new THREE.Vector2() }, seed: { value: 0 }
  })

  // start compiling these early, next to everything else
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  for (const [p, rt] of [[ao, aoFast[0]], [blur, aoFast[0]], [add, sum], [end, null]]) {
    renderer.setRenderTarget(rt)
    renderer.compile(p._mesh, flat)
  }
  renderer.setRenderTarget(null)

  let W = 4
  let H = 4
  let quality = 1
  function size(w, h) {
    W = Math.round(w)
    H = Math.round(h)
    slow.setSize(W, H)
    sum.setSize(W, H)
    spin.setSize(Math.round(W * 0.8), Math.round(H * 0.8))
    aoSlow.forEach(t => t.setSize(Math.ceil(W / 2), Math.ceil(H / 2)))
    mirror.setSize(Math.ceil(W * 0.4), Math.ceil(H * 0.4))
    resize()
  }
  function resize() {
    const [w, h] = [Math.round(W * quality), Math.round(H * quality)]
    fast.setSize(w, h)
    aoFast.forEach(t => t.setSize(Math.ceil(w / 2), Math.ceil(h / 2)))
    end.material.uniforms.px.value.set(1 / w, 1 / h)
    restart()
  }

  // ---------- flat reflections: the scene from behind the glass, or from under the desk ----------
  const back = new THREE.PerspectiveCamera()
  const flip = new THREE.Matrix4()
  const plane = new THREE.Plane()
  const clip = new THREE.Vector4()
  const q = new THREE.Vector4()
  const HALF = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  back.matrixAutoUpdate = false
  function reflect(view, camera) {
    const r = view.reflect
    if (!r || r.plane.distanceToPoint(camera.position) < 0) return
    const { normal: n, constant: d } = r.plane
    flip.set(
      1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, -2 * n.x * d,
      -2 * n.x * n.y, 1 - 2 * n.y * n.y, -2 * n.y * n.z, -2 * n.y * d,
      -2 * n.x * n.z, -2 * n.y * n.z, 1 - 2 * n.z * n.z, -2 * n.z * d, 0, 0, 0, 1)
    // mirrored across x as well, so that triangles keep their winding
    back.matrixWorld.multiplyMatrices(flip, camera.matrixWorld).scale(q.set(-1, 1, 1, 1))
    back.matrixWorldInverse.copy(back.matrixWorld).invert()
    back.matrixWorldAutoUpdate = false
    const P = back.projectionMatrix.copy(camera.projectionMatrix)
    P.elements[8] *= -1
    shared.reflectMatrix.value.copy(HALF).multiply(P).multiply(back.matrixWorldInverse)
    plane.copy(r.plane).applyMatrix4(back.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const e = P.elements
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
    clip.multiplyScalar(2 / clip.dot(q))
    e[2] = clip.x
    e[6] = clip.y
    e[10] = clip.z + 1 - 0.003
    e[14] = clip.w
    back.projectionMatrixInverse.copy(P).invert()
    back.layers.set(r.layer || 0)
    const seen = r.hide?.visible
    if (r.hide) r.hide.visible = false
    shared.reflectMap.value = black
    renderer.setRenderTarget(mirror)
    renderer.autoClear = true
    renderer.render(r.scene, back)
    if (r.hide) r.hide.visible = seen
    shared.reflectMap.value = mirror.texture
  }

  function occlude(rt, pair, camera, radius, turn) {
    const u = ao.material.uniforms
    u.tDepth.value = rt.depthTexture
    u.P.value = camera.projectionMatrix
    u.invP.value = camera.projectionMatrixInverse
    u.size.value.set(pair[0].width, pair[0].height)
    u.radius.value = radius
    u.turn.value = turn
    renderer.setRenderTarget(pair[0])
    ao.render(renderer)
    const b = blur.material.uniforms
    b.tAo.value = pair[0].texture
    b.dir.value.set(1 / pair[0].width, 0)
    renderer.setRenderTarget(pair[1])
    blur.render(renderer)
    b.tAo.value = pair[1].texture
    b.dir.value.set(0, 1 / pair[0].height)
    renderer.setRenderTarget(pair[0])
    blur.render(renderer)
  }
  // scenes share one depth buffer, so the room can stand in the hall's open door
  function draw(rt, view, camera) {
    renderer.setRenderTarget(rt)
    view.scenes.forEach((s, i) => {
      renderer.autoClear = !i
      renderer.render(s, camera)
    })
    renderer.autoClear = true
  }
  const only = new THREE.PerspectiveCamera()
  const ball = new THREE.Sphere()
  const seen = new THREE.Frustum()
  const both = new THREE.Matrix4()
  const turning = (view, camera) => {
    if (!view.spin) return false
    view.spin.getWorldPosition(ball.center)
    ball.radius = view.spin.userData.reach
    return seen.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(ball)
  }
  function finish(view, camera) {
    const u = end.material.uniforms
    u.spin.value = turning(view, camera) ? 1 : 0
    if (u.spin.value) {
      only.copy(camera, false)
      only.layers.set(SPIN)
      only.updateMatrixWorld()
      renderer.setClearColor(0, 0)
      renderer.setRenderTarget(spin)
      // under the lamps where they really are, not where the still image has nudged them
      const nudged = moved ? view.lamps.map(({ light }) => [light, light.position.clone()]) : []
      nudged.forEach(([l]) => { l.position.copy(home.get(l)); l.updateMatrixWorld() })
      renderer.render(view.scenes.at(-1), only)
      nudged.forEach(([l, p]) => { l.position.copy(p); l.updateMatrixWorld() })
      renderer.setClearColor(view.clear, 1)
      u.tDepth.value = (u.still.value > 0.5 ? slow : fast).depthTexture
    }
    u.exposure.value = view.exposure
    u.bloom.value = view.bloom ?? 0.5
    renderer.setRenderTarget(null)
    end.render(renderer)
    view.sharp?.draw(renderer, camera, (u.still.value > 0.5 ? slow : fast).depthTexture, W, H)
    if (view.over) {
      renderer.autoClear = false
      renderer.render(view.over, camera)
      renderer.autoClear = true
    }
  }

  // ---------- the still image ----------
  let n = 0 // samples finished
  let row = 0
  let rows = 4
  let shown = 0
  let moved = false // lamps are away from home
  const home = new Map()
  function lamps(view, i) {
    for (const { light, move } of view.lamps || []) {
      if (!home.has(light)) home.set(light, light.position.clone())
      light.position.copy(home.get(light))
      if (i >= 0) move(light.position, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5)
      light.updateMatrixWorld()
      light.shadow.needsUpdate = true
    }
    moved = i >= 0
  }
  function restart() {
    n = row = shown = 0
    end.material.uniforms.still.value = 0
  }
  const eye = new THREE.PerspectiveCamera()
  function strip(view, camera) {
    if (!row) {
      lamps(view, n)
      eye.copy(camera, false)
      const v = camera.view
      eye.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX + (halton(n + 1, 2) - 0.5) * (v.width / W), v.offsetY + (halton(n + 1, 3) - 0.5) * (v.height / H), v.width, v.height)
      eye.updateMatrixWorld()
      reflect(view, eye)
    }
    const h = Math.ceil(H / rows)
    slow.scissorTest = true
    slow.scissor.set(0, row * h, W, h)
    draw(slow, view, eye)
    slow.scissorTest = false
    if (++row < rows) return
    row = 0
    occlude(slow, aoSlow, eye, view.ao, n * 0.618)
    renderer.setRenderTarget(sum)
    if (!n) {
      renderer.setClearColor(0, 0)
      renderer.clear()
      renderer.setClearColor(view.clear, 1)
    }
    renderer.autoClear = false
    add.render(renderer)
    renderer.autoClear = true
    end.material.uniforms.weight.value = ++n
  }

  return {
    size,
    targets: { fast, slow },
    quality: () => quality,
    setQuality: q => { quality = q; resize() },
    done: () => n >= SAMPLES,
    // a new picture, because something in view moved
    move(view, camera) {
      if (moved) lamps(view, -1)
      restart()
      renderer.setClearColor(view.clear, 1)
      reflect(view, camera)
      draw(fast, view, camera)
      occlude(fast, aoFast, camera, view.ao, 0)
      finish(view, camera)
    },
    // nothing moved: add to the still image. gap: seconds the last frame took
    hold(view, camera, gap) {
      const busy = n < SAMPLES
      if (busy) {
        if (!row) rows = Math.min(16, Math.max(2, Math.round(rows * (gap > 0.045 ? 1.5 : gap < 0.022 ? 0.75 : 1))))
        strip(view, camera)
      }
      if (n >= SHOW && shown < 1) shown = Math.min(1, shown + gap * 4)
      end.material.uniforms.still.value = shown * shown * (3 - 2 * shown)
      if (busy || shown < 1 || view.over || turning(view, camera)) finish(view, camera)
    },
    // run every sample at once, for checks
    settle(view, camera) {
      rows = 1
      while (n < SAMPLES) strip(view, camera)
      shown = 1
      end.material.uniforms.still.value = 1
      finish(view, camera)
    }
  }
}

// one for all three places: a new one would compile its shaders again
let pm
// black surroundings of the same kind, so that shaders can be compiled before the real ones exist
export function noSurroundings(renderer) {
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType })
  pm = new THREE.PMREMGenerator(renderer)
  const made = pm.fromCubemap(rt.texture)
  rt.dispose()
  return made.texture
}
// what a place looks like from its middle, as light for everything in it
// One side at a time with a pause between, so that the preloader gets its turn on the card.
export async function surroundings(renderer, scene, at, hide, pause) {
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const cube = new THREE.CubeCamera(0.2, 260, rt)
  cube.position.copy(at)
  cube.coordinateSystem = renderer.coordinateSystem
  cube.updateCoordinateSystem()
  cube.updateMatrixWorld()
  hide.forEach(o => (o.visible = false))
  // the second time round, walls also carry the light that bounced off the first
  let last
  for (let i = 0; i < 2; i++) {
    for (const [n, side] of cube.children.entries()) {
      rt.texture.generateMipmaps = n === 5
      renderer.setRenderTarget(rt, n)
      renderer.render(scene, side)
      renderer.setRenderTarget(null)
      await pause()
    }
    const made = pm.fromCubemap(rt.texture)
    last?.dispose()
    last = made
    scene.environment = made.texture
    await pause()
  }
  hide.forEach(o => (o.visible = true))
  rt.dispose()
}
