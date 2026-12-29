// Every surface in the three scenes. The GPU paints one tiling map per kind of material from
// layered noise when the page loads: normal in RG, roughness in B, height in A. One patched
// standard material then uses it for relief, gloss, colour variation and shade in the
// crevices, and adds light through thin things, a rim at grazing angles and flat reflections.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p, vec2 per) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  vec2 a = mod(i, per), b = mod(i + 1., per);
  return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
}
float fbm(vec2 u, vec2 per, int n) {
  float s = 0., a = .5, t = 0.;
  for (int i = 0; i < 7; i++) { if (i >= n) break; s += a * noise(u * per, per); t += a; a *= .5; per *= 2.; }
  return s / t;
}
// nearest and second nearest cell, and the nearest cell's own random number
vec3 cells(vec2 u, float per) {
  vec2 p = u * per, i = floor(p), f = fract(p);
  float a = 9., b = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), c = mod(i + g, per);
    vec2 o = vec2(hash(c), hash(c + 17.3));
    float d = length(g + .15 + o * .7 - f);
    if (d < a) { b = a; a = d; id = hash(c + 5.1); } else if (d < b) b = d;
  }
  return vec3(a, b, id);
}`

// h(u) is the height, r(u, h) the roughness (0.5 leaves the material's own value alone).
// deep: how strongly the height bends the normal
const KINDS = {
  satin: { deep: 0.25, h: 'return .5 + (fbm(u, vec2(40.), 4) - .5) * .5 + (fbm(u, vec2(5.), 3) - .5) * .5;', r: 'return .5 + (fbm(u, vec2(7.), 5) - .5) * 1.3;' },
  plaster: { deep: 1.5, h: `float a = fbm(u, vec2(4.), 7), b = fbm(fract(u + .3), vec2(46.), 4); vec3 c = cells(u, 18.);
    float pit = smoothstep(.09, .0, c.x) * step(.93, c.z); return clamp(.5 + (a - .5) * .7 + (b - .5) * .4 - pit * .12, 0., 1.);`, r: 'return .55 + (h - .5) * .4;' },
  wood: { deep: 1.1, h: `float w = fbm(u, vec2(2., 5.), 4); float ring = u.y * 9. + w * 3.4;
    float g = pow(abs(fract(ring) * 2. - 1.), 1.7); float fibre = noise(u * vec2(3., 210.), vec2(3., 210.)) * .55 + noise(u * vec2(7., 470.), vec2(7., 470.)) * .45;
    float pore = smoothstep(.74, .95, noise(u * vec2(16., 380.), vec2(16., 380.)));
    return clamp(.16 + g * .36 + fibre * .26 + (fbm(u, vec2(3., 14.), 4) - .5) * .5 - pore * .2 * (1. - g * .5), 0., 1.);`, r: 'return .62 - h * .35 + (fbm(u, vec2(6.), 5) - .5) * .7;' },
  weave: { deep: 1.5, h: `vec2 p = u * 110.; vec2 c = floor(p), f = fract(p) - .5; float o = mod(c.x + c.y, 2.);
    float t = o > .5 ? sqrt(max(0., 1. - f.y * f.y * 4.)) * (.75 + .25 * cos(f.x * 3.14)) : sqrt(max(0., 1. - f.x * f.x * 4.)) * (.75 + .25 * cos(f.y * 3.14));
    return clamp(t * .55 + noise(u * 330., vec2(330.)) * .2 + (fbm(u, vec2(4.), 5) - .5) * .55 + .12, 0., 1.);`, r: 'return .6 - h * .15;' },
  fleece: { deep: 1.7, h: `vec2 q = u + (vec2(fbm(u, vec2(9.), 3), fbm(u + .37, vec2(9.), 3)) - .5) * .05;
    return clamp(fbm(q, vec2(64.), 5) * .8 + (1. - cells(fract(q), 60.).x) * .3 + (fbm(u, vec2(4.), 4) - .5) * .6 - .1, 0., 1.);`, r: 'return .65;' },
  carpet: { deep: 2.4, h: `vec3 c = cells(u, 84.); return clamp((1. - c.x * 1.25) * (.55 + c.z * .5) + (fbm(u, vec2(4.), 5) - .5) * .5 + noise(u * 400., vec2(400.)) * .15, 0., 1.);`, r: 'return .7;' },
  metal: { deep: 0.35, h: 'return .3 + noise(u * vec2(5., 420.), vec2(5., 420.)) * .3 + fbm(u, vec2(5.), 5) * .3;', r: 'return .3 + noise(u * vec2(4., 300.), vec2(4., 300.)) * .3 + (fbm(u, vec2(6.), 6) - .3) * .55;' },
  pebble: { deep: 0.9, h: 'vec3 c = cells(u, 90.); return clamp(1. - c.x * c.x * .9 - fbm(u, vec2(5.), 4) * .3, 0., 1.);', r: 'return .45 + (fbm(u, vec2(5.), 6) - .5) * 1.1;' },
  paper: { deep: 0.7, h: `float a = noise(u * vec2(40., 190.), vec2(40., 190.)), b = noise(u.yx * vec2(46., 170.) + 9., vec2(46., 170.));
    return clamp(.3 + (max(a, b) - .5) * .4 + (fbm(u, vec2(6.), 6) - .5) * .8 + .2, 0., 1.);`, r: 'return .6;' },
  concrete: { deep: 1.8, h: `vec3 c = cells(u, 46.); float a = fbm(u, vec2(4.), 7);
    return clamp(.55 + (a - .5) * .9 + (noise(u * 300., vec2(300.)) - .5) * .22 - smoothstep(.2, .05, c.x) * step(.86, c.z) * .45, 0., 1.);`, r: 'return .55 + (h - .5) * .3;' },
  asphalt: { deep: 2.6, h: `vec3 c = cells(u, 74.); return clamp((1. - smoothstep(.1, .62, c.x)) * (.45 + c.z * .5) + noise(u * 380., vec2(380.)) * .16 + (fbm(u, vec2(3.), 5) - .5) * .5, 0., 1.);`, r: 'return .6;' },
  terrazzo: { deep: 0.15, h: `vec3 c = cells(u, 40.), d = cells(u + .41, 88.); float chip = smoothstep(.02, .1, c.y - c.x) * smoothstep(.5, .4, c.x);
    float bit = smoothstep(.03, .12, d.y - d.x) * smoothstep(.42, .34, d.x); return clamp(.5 + chip * (c.z - .55) * .9 + (1. - chip) * bit * (d.z - .5) * .6 + (fbm(u, vec2(4.), 5) - .5) * .3, 0., 1.);`, r: 'return .5 + (fbm(u, vec2(5.), 6) - .5) * 1.4;' },
  tile: { deep: 5.5, h: `vec2 p = u * vec2(10., 6.); vec2 c = floor(p), f = fract(p); float k = hash(mod(c, vec2(10., 6.)));
    float barrel = sqrt(max(0., 1. - pow(f.x * 2. - 1., 2.))); return clamp(barrel * .55 * (1. - f.y * .35) + k * .16 + fbm(u, vec2(12.), 5) * .2 - smoothstep(.93, 1., f.y) * .3, 0., 1.);`, r: 'return .55;' },
  bark: { deep: 4., h: `float w = fbm(u, vec2(4., 6.), 4); float a = 1. - abs(fract(u.y * 11. + w * 4.) * 2. - 1.);
    return clamp(a * .5 + fbm(u, vec2(14., 60.), 5) * .55 + (fbm(u, vec2(5.), 4) - .5) * .4, 0., 1.);`, r: 'return .7;' },
  lawn: { deep: 2.2, h: `return clamp(fbm(u, vec2(90., 90.), 4) * .7 + (fbm(u, vec2(4.), 6) - .5) * 1.1 + .15, 0., 1.);`, r: 'return .7;' }
}
// size: units of the room per tile. bump, vary and gloss scale the relief, the colour
// variation and the roughness variation. thin: light let through, rim: light at the edges
const LOOK = {
  satin: { size: 5, bump: 0.5, vary: 0.07, gloss: 0.3, rim: 0.25 },
  plaster: { size: 9, bump: 0.8, vary: 0.13, gloss: 0.2, rim: 0 },
  wood: { size: 7, bump: 0.4, vary: 0.2, gloss: 0.3, rim: 0.08 },
  weave: { size: 2.6, bump: 0.9, vary: 0.35, gloss: 0.1, rim: 0.5, thin: 0.35 },
  fleece: { size: 3.4, bump: 1, vary: 0.4, gloss: 0.1, rim: 0.7, thin: 0.4 },
  carpet: { size: 3, bump: 0.9, vary: 0.6, gloss: 0.1, rim: 0 },
  metal: { size: 3, bump: 0.6, vary: 0.05, gloss: 0.35, rim: 0.15 },
  pebble: { size: 0.8, bump: 0.16, vary: 0.05, gloss: 0.25, rim: 0.3 },
  paper: { size: 2.6, bump: 0.45, vary: 0.1, gloss: 0.1, rim: 0.05, thin: 0.2 },
  concrete: { size: 14, bump: 0.7, vary: 0.35, gloss: 0.2, rim: 0 },
  asphalt: { size: 9, bump: 0.8, vary: 0.7, gloss: 0.2, rim: 0 },
  terrazzo: { size: 3.6, bump: 0.3, vary: 0.5, gloss: 0.35, rim: 0 },
  tile: { size: 22, bump: 1, vary: 0.7, gloss: 0.2, rim: 0.1 },
  bark: { size: 9, bump: 1, vary: 1, gloss: 0.1, rim: 0.1 },
  lawn: { size: 18, bump: 0.8, vary: 0.9, gloss: 0.1, rim: 0 }
}

// Phones close a page that uses too much graphics memory, so theirs gets smaller images.
export const phone = Math.min(innerWidth, innerHeight) < 600
const maps = {}
export const shared = {
  rimColor: { value: new THREE.Color('#ffe2b0') },
  reflectMap: { value: null },
  reflectMatrix: { value: new THREE.Matrix4() }
}
// a map drawn once by a fragment shader
// The texture is usable at once but blank: its shader compiles in the background, next to all
// the others, and finishBakes draws it.
const unbaked = []
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
export function bake(renderer, w, h, body, opts = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 12, ...opts })
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `precision highp float; varying vec2 vUv; ${NOISE} ${body}`,
    depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending
  }))
  renderer.setRenderTarget(rt)
  unbaked.push({ rt, quad, ready: renderer.compileAsync(quad._mesh, flat).catch(() => {}) })
  renderer.setRenderTarget(null)
  return rt.texture
}
export async function finishBakes(renderer, step) {
  for (const { rt, quad, ready } of unbaked.splice(0)) {
    await ready
    renderer.setRenderTarget(rt)
    quad.render(renderer)
    renderer.setRenderTarget(null)
    quad.material.dispose()
    quad.dispose()
    await step()
  }
}
export function bakeSurfaces(renderer) {
  const names = Object.keys(KINDS)
  for (const k of names) {
    const { h, r, deep } = KINDS[k]
    const S = phone ? 512 : k === 'wood' ? 2048 : 1024
    maps[k] = bake(renderer, S, S, `
      float height(vec2 u) { u = fract(u); ${h} }
      float rough(vec2 u, float h) { ${r} }
      void main() {
        float e = 1. / ${S}.;
        float a = height(vUv);
        vec2 d = vec2(height(vUv + vec2(e, 0.)) - a, height(vUv + vec2(0., e)) - a) * ${(deep * S / 256).toFixed(3)};
        vec3 n = normalize(vec3(-d, 1.));
        gl_FragColor = vec4(n.xy * .5 + .5, clamp(rough(vUv, a), 0., 1.), a);
      }`)
  }
}

const VERT = `
attribute vec2 duv;
varying vec2 vDuv;
#ifdef PLANAR
  uniform mat4 reflectMatrix;
  varying vec4 vRefl;
#endif
`
const FRAG = `
varying vec2 vDuv;
uniform sampler2D detail;
uniform vec4 detailK;   // tiles per unit, relief, colour variation, roughness variation
uniform vec3 rimColor;
uniform vec4 thinK;     // colour of the light let through, and how far it wraps round
uniform float rimK;
#ifdef WOOD
  uniform vec3 woodDark;
  uniform vec3 woodLight;
#endif
#ifdef PLANAR
  uniform sampler2D reflectMap;
  uniform float reflectK;
  uniform float reflectBlur;
  varying vec4 vRefl;
#endif
vec4 grain;
float patchy;
`
const THIN = `
void RE_Direct_Thin( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  float nl = dot( geometryNormal, directLight.direction );
  float w = thinK.w;
  // light that enters past the terminator, and light that comes straight through from behind
  float under = max( 0., ( nl + w ) / ( 1. + w ) ) - saturate( nl );
  float through = pow( saturate( dot( geometryViewDir, - normalize( directLight.direction + geometryNormal * .35 ) ) ), 3. ) * w;
  reflectedLight.directDiffuse += directLight.color * thinK.rgb * ( max( under, 0. ) * .8 + through ) * BRDF_Lambert( material.diffuseColor );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Thin
`
function patch(shader) {
  Object.assign(shader.uniforms, this.userData.u)
  shader.vertexShader = VERT + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vDuv = duv;
    #ifdef PLANAR
      vRefl = reflectMatrix * modelMatrix * vec4( transformed, 1. );
    #endif`)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAG}`)
    .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n#ifdef THIN\n${THIN}\n#endif`)
    .replace('#include <map_fragment>', `
      #ifdef LIVE_MAP
        vec4 texel = texture2D( map, vMapUv );
        texel.rgb = mix( pow( ( texel.rgb + 0.055 ) / 1.055, vec3( 2.4 ) ), texel.rgb / 12.92, vec3( lessThanEqual( texel.rgb, vec3( 0.04045 ) ) ) );
        diffuseColor *= texel;
      #else
        #include <map_fragment>
      #endif
      grain = texture2D( detail, vDuv * detailK.x );
      patchy = texture2D( detail, vDuv.yx * detailK.x * .173 + .37 ).a;
      #ifdef WOOD
        diffuseColor.rgb = grain.a < .5 ? mix( woodDark, diffuseColor.rgb, grain.a * 2. ) : mix( diffuseColor.rgb, woodLight, grain.a * 2. - 1. );
        diffuseColor.rgb *= .8 + patchy * .4;
      #else
        diffuseColor.rgb *= max( vec3( .05 ), 1. + ( ( grain.a - .5 ) * .7 + ( patchy - .5 ) * .6 ) * 2. * detailK.z );
      #endif`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( roughness + ( ( grain.b - .5 ) + ( patchy - .5 ) * .5 ) * detailK.w, .05, 1. );')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition );
        vec2 s0 = dFdx( vDuv ), s1 = dFdy( vDuv );
        vec3 a = cross( q1, normal ), b = cross( normal, q0 );
        vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
        float m = max( dot( T, T ), dot( B, B ) );
        float k = m == 0. ? 0. : inversesqrt( m );
        vec2 g = ( grain.rg * 2. - 1. ) * detailK.y;
        normal = normalize( normal + ( T * g.x + B * g.y ) * k );
      }`)
    .replace('#include <aomap_fragment>', `
      float crevice = mix( 1., smoothstep( -.1, .6, grain.a ), min( 1., detailK.y ) * .5 );
      reflectedLight.indirectDiffuse *= crevice;
      reflectedLight.indirectSpecular *= crevice;
      float graze = 1. - saturate( dot( normal, geometryViewDir ) );
      #ifdef PLANAR
        vec2 ruv = vRefl.xy / vRefl.w + ( normal - nonPerturbedNormal ).xy * .035;
        float lod = reflectBlur;
        vec2 px = exp2( lod ) / vec2( textureSize( reflectMap, 0 ) ) * .7;
        vec3 seen = ( textureLod( reflectMap, ruv + px * vec2( .7, .3 ), lod ).rgb + textureLod( reflectMap, ruv + px * vec2( -.3, .7 ), lod ).rgb
          + textureLod( reflectMap, ruv + px * vec2( -.7, -.3 ), lod ).rgb + textureLod( reflectMap, ruv + px * vec2( .3, -.7 ), lod ).rgb ) * .25;
        float gloss = .075 + .925 * pow( graze, 4. );
        #ifdef MIRROR
          totalEmissiveRadiance = mix( totalEmissiveRadiance, seen * .92, reflectK );
          gloss = 0.;
        #endif
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, min( seen, vec3( 6. ) ) * gloss * crevice, reflectK );
      #endif
      // fresnel trim light, tinted by the place and only where some light reaches
      vec3 lit = reflectedLight.indirectDiffuse + reflectedLight.directDiffuse * .5;
      reflectedLight.directSpecular += rimColor * rimK * pow( graze, 3.5 ) * ( .02 + dot( lit, vec3( .4 ) ) );`)
}

// colour plus { kind, map, roughness, metalness, thin, rim, size, bump, vary, planar, live }
export function surf(color, { kind = 'satin', thin, rim, size, bump, vary, gloss, dark, light, planar, live, unit = 1, ...o } = {}) {
  const k = LOOK[kind]
  const mat = new THREE.MeshStandardMaterial({ color, roughness: kind === 'satin' ? 0.55 : 0.85, ...o })
  const see = thin ?? k.thin ?? 0
  mat.userData.u = {
    detail: { value: maps[kind] },
    detailK: { value: new THREE.Vector4(1 / ((size ?? k.size) * unit), bump ?? k.bump, vary ?? k.vary, gloss ?? k.gloss) },
    rimColor: shared.rimColor,
    rimK: { value: rim ?? k.rim },
    thinK: { value: new THREE.Vector4(1, 0.82, 0.62, see) }
  }
  mat.defines = { STANDARD: '' }
  if (see) mat.defines.THIN = 1
  if (live) mat.defines.LIVE_MAP = 1
  if (kind === 'wood' && dark) {
    mat.defines.WOOD = 1
    mat.userData.u.woodDark = { value: new THREE.Color(dark) }
    mat.userData.u.woodLight = { value: new THREE.Color(light) }
  }
  if (planar) {
    mat.defines.PLANAR = 1
    Object.assign(mat.userData.u, { reflectMap: shared.reflectMap, reflectMatrix: shared.reflectMatrix, reflectK: { value: 0 }, reflectBlur: { value: planar } })
  }
  mat.onBeforeCompile = patch
  mat.customProgramCacheKey = () => 'surface'
  mat.userData.surface = true
  return mat
}
export const timber = (base, dark, light, o = {}) => surf(base, { kind: 'wood', dark, light, roughness: 0.5, ...o })

// ---------- where the detail sits on each mesh ----------
// Boxes get every face laid out flat in real units with the grain along the longest side.
// Everything else keeps its own uv, stretched to its real size.
const A = new THREE.Vector3()
const B = new THREE.Vector3()
const C = new THREE.Vector3()
let count = 0
function place(geo, scale) {
  const p = geo.attributes.position
  const out = new Float32Array(p.count * 2)
  const shift = [(count * 3.713) % 7, (count++ * 5.197) % 11]
  const boxy = /Box|Extrude|Shape/.test(geo.type)
  if (boxy || !geo.attributes.uv) {
    geo.computeBoundingBox()
    geo.boundingBox.getSize(A).multiply(scale)
    const dim = A.toArray()
    const n = geo.attributes.normal
    const write = (i, axis) => {
      const [u, v] = [0, 1, 2].filter(a => a !== axis).sort((a, b) => dim[b] - dim[a])
      out[i * 2] = p.getComponent(i, u) * scale.getComponent(u) + shift[0]
      out[i * 2 + 1] = p.getComponent(i, v) * scale.getComponent(v) + shift[1] + axis * 2.31
    }
    const main = v => (Math.abs(v.x) > Math.abs(v.y) && Math.abs(v.x) > Math.abs(v.z) ? 0 : Math.abs(v.y) > Math.abs(v.z) ? 1 : 2)
    if (geo.index) for (let i = 0; i < p.count; i++) write(i, main(A.fromBufferAttribute(n, i)))
    else for (let i = 0; i < p.count; i += 3) {
      A.fromBufferAttribute(p, i)
      B.fromBufferAttribute(p, i + 1).sub(A)
      C.fromBufferAttribute(p, i + 2).sub(A)
      const axis = main(B.cross(C))
      for (let j = 0; j < 3; j++) write(i + j, axis)
    }
  } else {
    const uv = geo.attributes.uv
    const sum = [0, 0]
    const of = [0, 0]
    const at = i => (geo.index ? geo.index.getX(i) : i)
    const total = geo.index ? geo.index.count : p.count
    const jump = Math.max(1, Math.floor(total / 3 / 400)) * 3
    for (let i = 0; i + 1 < total; i += jump) for (let e = 0; e < 3; e++) {
      const [a, b] = [at(i + e), at(i + ((e + 1) % 3))]
      const du = Math.abs(uv.getX(a) - uv.getX(b))
      const dv = Math.abs(uv.getY(a) - uv.getY(b))
      const len = A.fromBufferAttribute(p, a).multiply(scale).distanceTo(B.fromBufferAttribute(p, b).multiply(scale))
      const k = du > dv * 20 ? 0 : dv > du * 20 ? 1 : -1
      if (k < 0 || !len) continue
      sum[k] += len
      of[k] += k ? dv : du
    }
    // turned shapes: measure along the outline, whose points are not evenly spaced
    const turned = geo.type === 'LatheGeometry' && geo.parameters.points
    const run = turned && turned.reduce((l, q, i) => [...l, i ? l[i - 1] + q.distanceTo(turned[i - 1]) : 0], [])
    const s = sum.map((v, k) => (of[k] ? v / of[k] : 1))
    for (let i = 0; i < p.count; i++) {
      out[i * 2] = uv.getX(i) * s[0] + shift[0]
      out[i * 2 + 1] = (run ? run[i % run.length] : uv.getY(i) * s[1]) + shift[1]
    }
  }
  geo.setAttribute('duv', new THREE.BufferAttribute(out, 2))
}
export function layOut(root) {
  root.updateMatrixWorld(true)
  root.traverse(o => {
    if (!o.isMesh || !o.material.userData.surface || o.geometry.attributes.duv) return
    const s = o.getWorldScale(new THREE.Vector3())
    // things that start out squashed flat and grow later
    if (Math.min(s.x, s.y, s.z) < 0.05) s.setScalar(Math.max(s.x, s.y, s.z))
    place(o.geometry, s)
  })
}
