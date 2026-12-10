import * as THREE from 'three'

/* Shared geometry of the cell: its size, a seeded random, and surface placement. */

export const HALF = 1.25 // half the straight section
export const R = 1 // body radius

export function mulberry(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Position, outward normal and orientation on the surface at length x, angle theta
 *  (theta 0 = top, PI/2 = facing +z, the viewer at rest). */
export function surfaceAt(x: number, theta: number, lift = 0) {
  let pos: THREE.Vector3, nrm: THREE.Vector3
  if (Math.abs(x) <= HALF) {
    nrm = new THREE.Vector3(0, Math.cos(theta), Math.sin(theta))
    pos = new THREE.Vector3(x, 0, 0).addScaledVector(nrm, R)
  } else {
    const dx = x - Math.sign(x) * HALF
    const r = Math.sqrt(Math.max(0, R * R - dx * dx))
    pos = new THREE.Vector3(x, r * Math.cos(theta), r * Math.sin(theta))
    nrm = new THREE.Vector3(dx, r * Math.cos(theta), r * Math.sin(theta)).normalize()
  }
  pos.addScaledVector(nrm, lift)
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm)
  return { pos, nrm, quat }
}

/** Whether a point in the bacterium's local space lies inside the body. */
export function insideBody(p: THREE.Vector3, margin = 0.97) {
  const cx = Math.max(-HALF, Math.min(HALF, p.x))
  return (p.x - cx) ** 2 + p.y * p.y + p.z * p.z < (R * margin) ** 2
}

