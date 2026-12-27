// Small helpers shared by the hostel front, the stairs and the bedroom.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvas } from './art.js'
import { surf } from './surface.js'

export const V = (x, y, z) => new THREE.Vector3(x, y, z)
export const c01 = v => Math.min(1, Math.max(0, v))
export const ease = t => t * t * (3 - 2 * t)
// how far v has got from a to b, 0 to 1
export const span = (v, a, b) => c01((v - a) / (b - a))
export const lerp = (a, b, t) => a + (b - a) * t

export const paint = surf
// edges are never perfectly sharp, and a small round catches the light
export const boxGeo = (w, h, d, r, max = 0.035) => {
  r ??= Math.min(max, Math.min(w, h, d) * 0.22)
  return r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)
}

export function kit(root, soft = 0.035) {
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = root) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  const flat = m => {
    m.castShadow = false
    return m
  }
  const block = (w, h, d, mat, x, y, z, r, parent = root) =>
    add(boxGeo(w, h, d, r, soft), mat, x, y, z, parent)
  const group = (x = 0, y = 0, z = 0, parent = root) => {
    const o = new THREE.Group()
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  // a bar between two points
  const bar = (a, b, r, mat, parent = root) => {
    const m = add(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14), mat, 0, 0, 0, parent)
    m.position.lerpVectors(a, b, 0.5)
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
    return m
  }
  const tube = (pts, r, mat, parent = root, n = 40) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 10), mat, 0, 0, 0, parent)
  const card = (w, h, mat, x, y, z, ry = 0, parent = root) => {
    const m = flat(add(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent))
    m.rotation.y = ry
    return m
  }
  return { add, flat, block, group, bar, tube, card }
}

// a surface from a function of u and v
export function surface(nu, nv, fn) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(p.getX(i) + 0.5, p.getY(i) + 0.5))
  g.computeVertexNormals()
  return g
}

// soft round glow, for lamps and for shade under furniture
export function softDot(rgb, size = 128) {
  const [c, x] = canvas(size, size)
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, `rgba(${rgb},1)`)
  g.addColorStop(0.45, `rgba(${rgb},.45)`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  x.fillStyle = g
  x.fillRect(0, 0, size, size)
  return c
}
