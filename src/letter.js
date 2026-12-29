// The resume as a folded letter. The shader is the "Paper Fold" component: the middle third
// swings open first, then the bottom third. Here the page's own scroll drives it, and the
// letter starts out lying in the desk's drawer.
import * as THREE from 'three'
import * as art from './art.js'
import { V, span, lerp, ease } from './kit.js'

export const PAPER = { w: 2.4, h: (2.4 * 2106) / 1489 }
const inOut = t => (t < 0.5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2)

const vertexShader = `
uniform float uProgress;
uniform float uFold1; // 1 folded, 0 flat
uniform float uFold2;
uniform vec2 uPaperSize;
varying vec2 vUv;
varying vec3 vNormal;
varying float vCreaseDist;

void main() {
  vUv = uv;
  vec3 pos = position;
  vec3 norm = normal;
  float h = uPaperSize.y;
  float L = h / 3.0;
  float c1 = h / 6.0;
  float c2 = -h / 6.0;
  float theta1 = uFold1 * 3.10;
  float theta2 = uFold2 * 3.10;
  // folded: the middle third is the outside, the bottom third is tucked in between
  float midThickness = 0.030 * uFold1;
  float botThickness = 0.015 * uFold2;

  if (pos.y >= c1) {
    pos.z = 0.0;
  } else if (pos.y >= c2) {
    float d1 = c1 - pos.y;
    pos.y = c1 - d1 * cos(theta1);
    pos.z = d1 * sin(theta1) + midThickness;
    norm = vec3(normal.x, sin(theta1), cos(theta1));
  } else {
    float d2 = c2 - pos.y;
    float total = theta1 + theta2;
    pos.y = c1 - L * cos(theta1) - d2 * cos(total);
    pos.z = L * sin(theta1) + d2 * sin(total) + botThickness;
    norm = vec3(normal.x, sin(total), cos(total));
  }
  vCreaseDist = min(abs(position.y - c1), abs(position.y - c2));
  pos.z += sin(position.x * 2.5) * cos(position.y * 2.0) * 0.003 * (1.0 - uProgress);
  vNormal = normalize(normalMatrix * norm);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`

const fragmentShader = `
uniform sampler2D uFrontTexture;
uniform sampler2D uBackTexture;
uniform float uFold1;
uniform float uFold2;
uniform vec3 uShade;
varying vec2 vUv;
varying vec3 vNormal;
varying float vCreaseDist;

void main() {
  bool front = gl_FrontFacing;
  // the tucked-in third must never show its print through the outside
  if (front && vUv.y < 0.333 && uFold2 > 0.15 && uFold1 > 0.15) front = false;
  vec3 paper = front ? texture2D(uFrontTexture, vUv).rgb : texture2D(uBackTexture, vec2(1.0 - vUv.x, vUv.y)).rgb;
  vec3 N = normalize(front ? vNormal : -vNormal);
  float light = max(dot(N, normalize(vec3(0.4, 0.8, 2.5))), 0.0) * 0.08 + 0.94;
  float crease = mix(0.88, 1.0, smoothstep(0.0, 0.12, vCreaseDist) + (1.0 - max(uFold1, uFold2)) * 0.6 * (1.0 - smoothstep(0.0, 0.12, vCreaseDist)));
  gl_FragColor = vec4(paper * light * crease * uShade, 0.0); // 0: already a finished colour, no tone curve
  #include <colorspace_fragment>
}`

function back() {
  const [c, x] = art.canvas(700, 990)
  const r = art.rng(12)
  x.fillStyle = '#f7f5f0'
  x.fillRect(0, 0, 700, 990)
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(120,105,80,.09)'
    x.fillRect(r() * 700, r() * 990, 2, 2)
  }
  // his name on the outside of the folded letter; the middle third faces out, upside down
  x.save()
  x.translate(350, 495)
  x.rotate(Math.PI)
  x.fillStyle = '#17120c'
  x.textAlign = 'center'
  x.letterSpacing = '-3px'
  x.font = '900 74px "Inter Variable"'
  x.fillText('HARIS FAROOQ.', 0, 26)
  x.restore()
  return c
}

export function buildLetter(scene) {
  const blank = art.canvas(4, 4)
  blank[1].fillStyle = '#fbf9f5'
  blank[1].fillRect(0, 0, 4, 4)
  const uniforms = {
    uProgress: { value: 0 },
    uFold1: { value: 1 },
    uFold2: { value: 1 },
    uShade: { value: new THREE.Vector3(1, 1, 1) }, // it is dim in the drawer
    uPaperSize: { value: new THREE.Vector2(PAPER.w, PAPER.h) },
    uFrontTexture: { value: art.texture(blank[0]) },
    uBackTexture: { value: art.texture(back()) }
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(PAPER.w, PAPER.h, 48, 160),
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: THREE.DoubleSide, toneMapped: false })
  )
  mesh.frustumCulled = false
  scene.add(mesh)
  // lying in the drawer, folded, until the last section
  const DESK = { p: V(3.8, -2.32, 2.62), r: [-Math.PI / 2, 0, 0.09], s: 0.74 }
  const UP = V(0.6, 3.4, 5.2)
  return {
    mesh,
    UP,
    textures: [uniforms.uFrontTexture, uniforms.uBackTexture],
    front: map => (uniforms.uFrontTexture.value = map),
    // out: how far the drawer is open. lift: from there to in front of you. p: opening, 0 to 1
    update(out, lift, p) {
      const f = ease(lift)
      const up = ease(span(lift, 0, 0.8)) // clear of the drawer before it turns to face you
      const turn = ease(span(lift, 0.2, 1))
      uniforms.uShade.value.set(lerp(0.6, 1, up), lerp(0.47, 1, up), lerp(0.29, 1, up))
      uniforms.uFold1.value = 1 - inOut(span(p, 0.05, 0.52))
      uniforms.uFold2.value = 1 - inOut(span(p, 0.48, 0.92))
      uniforms.uProgress.value = p
      mesh.scale.setScalar(lerp(DESK.s, 1, f))
      mesh.position.set(lerp(DESK.p.x, UP.x, turn), lerp(DESK.p.y, UP.y + lerp(-0.95, 0, p), up), lerp(DESK.p.z + out * 2.1, UP.z, f))
      mesh.rotation.set(lerp(DESK.r[0], lerp(0.12, 0, p), turn), lerp(DESK.r[1], lerp(-0.06, 0, p), turn), lerp(DESK.r[2], lerp(0.02, 0, p), turn))
    }
  }
}
