import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { rig, handles } from '../rig'

const p = new THREE.Vector3()
const centre = new THREE.Vector3()
// the same breakpoint styles.css uses to place it at the foot of the screen
// the hero's words, which the signature must not sit on
const WORDS = '.hero-title > span, .hero-lede, .hero-actions, .hero-stats li, .eyebrow'
const narrow = typeof window !== 'undefined' ? window.matchMedia('(max-width: 860px)') : null

/**
 * Keeps the hero signature just below the cell on desktop: about two hundred
 * points of the real body surface are projected each frame (so the jelly
 * squash, the bob and the camera's drift are all followed) and the label is
 * centred under the cell, a little below its lowest point on screen.
 * Runs after the camera rig, so it reads this frame's camera.
 */
export function SignatureAnchor() {
  const camera = useThree((s) => s.camera)
  let samples: Float32Array | null = null
  const last = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  useFrame(() => {
    const el = rig.signature
    const body = handles.body
    if (!el || !body) return
    // narrow screens place it with CSS
    if (narrow?.matches) {
      el.style.transform = ''
      el.style.opacity = ''
      return
    }
    // past the opening screen it has faded out with the hero
    if (rig.s > -0.2) return
    const box = el.parentElement?.getBoundingClientRect()
    if (!box) return
    if (!samples) {
      const pos = body.geometry.attributes.position
      const step = Math.max(1, Math.floor(pos.count / 200))
      const out: number[] = []
      for (let i = 0; i < pos.count; i += step) out.push(pos.getX(i), pos.getY(i), pos.getZ(i))
      samples = new Float32Array(out)
    }
    body.updateWorldMatrix(true, false)
    const w = window.innerWidth
    const h = window.innerHeight
    if (last.current && (last.current.w !== w || last.current.h !== h)) last.current = null
    let bottom = -Infinity
    let left = Infinity
    let right = -Infinity
    for (let i = 0; i < samples.length; i += 3) {
      p.set(samples[i], samples[i + 1], samples[i + 2]).applyMatrix4(body.matrixWorld).project(camera)
      bottom = Math.max(bottom, ((1 - p.y) / 2) * h)
      const x = ((p.x + 1) / 2) * w
      left = Math.min(left, x)
      right = Math.max(right, x)
    }
    centre.setFromMatrixPosition(body.matrixWorld).project(camera)

    // Under the middle of the body if that is clear of the hero's words;
    // otherwise the nearest clear spot, sliding along under the cell and then
    // further down. Never off screen, never over the controls at the bottom.
    const label = el.firstElementChild as HTMLElement | null
    const sw = label?.offsetWidth ?? 200
    const sh = label?.offsetHeight ?? 30
    const pad = 14
    const blocks: DOMRect[] = []
    el.parentElement?.querySelectorAll(WORDS).forEach((n) => {
      const r = n.getBoundingClientRect()
      if (r.width && r.height) blocks.push(r)
    })
    const clear = (cx: number, y: number) =>
      blocks.every((r) => cx + sw / 2 + pad <= r.left || cx - sw / 2 - pad >= r.right || y + sh + pad <= r.top || y - pad >= r.bottom)
    const fits = (cx: number, y: number) => cx - sw / 2 >= Math.max(8, left - 40) && cx + sw / 2 <= Math.min(w - 24, right + 40) && y + sh <= h - 96
    const mid = Math.min(right - sw / 2, Math.max(left + sw / 2, ((centre.x + 1) / 2) * w))
    const xs = [mid, ...blocks.flatMap((r) => [r.right + pad + sw / 2, r.left - pad - sw / 2])]
    let best: { x: number; y: number; cost: number } | null = null
    for (let dy = 0; dy <= 240; dy += 12) {
      const y = bottom + 14 + dy
      for (const cx of xs) {
        if (!fits(cx, y) || !clear(cx, y)) continue
        const cost = Math.abs(cx - mid) + dy * 2.5
        if (!best || cost < best.cost) best = { x: cx, y, cost }
      }
    }
    if (best) last.current = { x: best.x, y: best.y, w, h }
    // while the hero fades the title spreads out and may leave no gap: hold the last good spot
    const spot = best ?? last.current
    el.style.opacity = spot ? '' : '0'
    if (!spot) return
    const x = spot.x
    const top = spot.y
    el.style.transform = `translate3d(${(x - box.left).toFixed(1)}px, ${(top - box.top).toFixed(1)}px, 0) translateX(-50%)`
  })
  return null
}
