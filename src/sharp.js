// Text has to be readable while the page moves, but the 3D picture is drawn smaller than the
// screen then. So the laptop's screen and the resume are drawn once more on top of the finished
// frame, straight from their images and at the screen's own resolution.
import * as THREE from 'three'

const HEAD = `
uniform sampler2D tDepth; uniform vec2 px; uniform vec2 range;
float away(float d) { return range.x * range.y / (range.y - d * (range.y - range.x)); }
// something clearly in front of it hides it
void hide() { if (away(gl_FragCoord.z) > away(textureLod(tDepth, gl_FragCoord.xy * px, 0.).r) + .07) discard; }
// four finer looks within each pixel instead of one soft one
vec3 crisp(sampler2D map, vec2 uv) {
  vec2 x = dFdx(uv), y = dFdy(uv);
  return (texture2D(map, uv + x * .125 + y * .375, -1.).rgb + texture2D(map, uv - x * .125 - y * .375, -1.).rgb
        + texture2D(map, uv + x * .375 - y * .125, -1.).rgb + texture2D(map, uv - x * .375 + y * .125, -1.).rgb) * .25;
}
float edge(vec2 uv) { vec2 e = min(uv, 1. - uv) / max(fwidth(uv), vec2(1e-6)); return clamp(min(e.x, e.y), 0., 1.); }
`

export function buildSharp({ screen, letter }) {
  const scene = new THREE.Scene()
  scene.matrixWorldAutoUpdate = false
  const own = { tDepth: { value: null }, px: { value: new THREE.Vector2() }, range: { value: new THREE.Vector2() } }
  const twin = (of, vertexShader, fragmentShader, uniforms, side) => {
    const m = new THREE.Mesh(of.geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, ...own }, side, transparent: true, toneMapped: false }))
    m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false
    m.frustumCulled = false
    scene.add(m)
    return m
  }
  const glass = twin(screen.mesh,
    'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    `${HEAD} uniform sampler2D map; uniform float dim; varying vec2 vUv;
    void main() {
      float a = edge(vUv);
      vec3 c = crisp(map, vUv); // the canvas is already in screen colours
      hide();
      c = mix(pow((c + .055) / 1.055, vec3(2.4)), c / 12.92, step(c, vec3(.04045))) * dim;
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }`, { map: { value: screen.map }, dim: { value: 1 } }, THREE.FrontSide)
  const from = letter.mesh.material
  const paper = twin(letter.mesh, from.vertexShader, HEAD + from.fragmentShader
    .replaceAll('texture2D(uFrontTexture, vUv).rgb', 'crisp(uFrontTexture, vUv)')
    .replace('vec4(paper * light * crease * uShade, 0.0)', 'vec4(paper * light * crease * uShade, edge(vUv))')
    .replace('bool front', 'hide();\n  bool front'), from.uniforms, THREE.DoubleSide)
  return {
    scene,
    draw(renderer, camera, depth, w, h) {
      own.tDepth.value = depth
      own.px.value.set(1 / w, 1 / h)
      own.range.value.set(camera.near, camera.far)
      glass.matrixWorld.copy(screen.mesh.matrixWorld)
      glass.material.uniforms.dim.value = screen.mat.color.r
      paper.matrixWorld.copy(letter.mesh.matrixWorld)
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(scene, camera)
      renderer.autoClear = true
    }
  }
}
