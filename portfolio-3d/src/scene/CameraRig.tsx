import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { rig, handles } from '../rig'
import { TIMELINE, PROJECTS } from '../data/content'

/*
 * The camera, driven by scroll.
 *
 * Shot -1 is the hero. Shots 0..T-1 are the timeline stickers, T..T+P-1 the
 * projects (inside the cell, riding along the chromosome), then a face-to-face
 * shot for recognition and a wide closing shot for contact. Each shot is a
 * position, a focus point and a depth-of-field setting; between two shots the
 * camera moves on an arc that swings out away from the body, so it travels
 * around the bacterium instead of cutting through it, except on purpose, when
 * it dives inside.
 *
 * Mouse parallax orbits the camera a few degrees around the focus point, so the
 * subject stays put on screen while everything behind it shifts.
 */

export type Shot = {
  pos: THREE.Vector3
  focus: THREE.Vector3
  bokeh: number
  range: number
  /** How far the arc swings out when leaving this shot. */
  arc: number
  /** Horizontal framing: positive pushes the subject left of centre. */
  shift: number
}

export const focus = new THREE.Vector3(0.3, 0, 0)
export const dof = { bokeh: 3, range: 3 }

const T = TIMELINE.length
const P = PROJECTS.length

function makeShot(): Shot {
  return { pos: new THREE.Vector3(), focus: new THREE.Vector3(), bokeh: 3, range: 3, arc: 0, shift: 0 }
}

export function CameraRig() {
  const { camera, size } = useThree()
  const shots = useMemo(() => Array.from({ length: T + P + 3 }, makeShot), [])
  const sSmooth = useRef(-1)
  const mouse = useRef(new THREE.Vector2())
  const v = useMemo(
    () => ({
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      local: new THREE.Vector3(),
      mid: new THREE.Vector3(),
      out: new THREE.Vector3(),
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      right: new THREE.Vector3(),
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      para: new THREE.Quaternion(),
      e: new THREE.Euler(0, 0, 0, 'YXZ'),
      center: new THREE.Vector3(),
    }),
    [],
  )
  const camQuat = useRef(new THREE.Quaternion().copy(camera.quaternion))

  /** Recompute every shot in world space: the bacterium bobs and turns, and the
   *  shots ride with it. */
  function updateShots() {
    const root = handles.root
    const wide = size.width / size.height > 1.05 && !rig.mobile

    // -1 → index 0: the hero
    const hero = shots[0]
    // On a phone the cell stands upright here (see Bacterium) so its whole
    // length, flagella included, fits the tall screen above and behind the title.
    hero.pos.set(0.7, 0.5, 9.6 * (rig.mobile ? 1.75 : 1))
    if (rig.mobile) hero.focus.set(-0.3, -1.9, 0)
    else hero.focus.set(0.35, -1.05, 0)
    hero.bokeh = 1.6
    hero.range = 3.6
    hero.arc = 1.2
    hero.shift = 0
    if (!root) return

    root.updateWorldMatrix(true, false)
    root.getWorldPosition(v.center)

    // stickers
    for (let i = 0; i < T; i++) {
      const s = shots[i + 1]
      const h = handles.stickers[i]
      if (h?.anchor && h?.mount) {
        h.anchor.getWorldPosition(s.focus)
        h.mount.getWorldPosition(s.pos)
        if (rig.mobile) s.pos.sub(s.focus).multiplyScalar(1.5).add(s.focus)
      }
      s.bokeh = 4.6
      s.range = 0.75
      s.arc = 1.1
      s.shift = wide ? 0.2 : 0
    }

    // projects: inside the cell, riding along the chromosome
    const spine = handles.spine
    for (let j = 0; j < P; j++) {
      const s = shots[T + 1 + j]
      if (spine) {
        const t = 0.06 + (j / Math.max(1, P - 1)) * 0.4
        spine.getPointAt(t, v.local)
        spine.getPointAt((t + 0.09) % 1, v.mid)
        // sit a little above and beside the strand, look along it
        v.out.set(0, 0.42, 0.34)
        s.pos.copy(v.local).add(v.out)
        s.focus.copy(v.mid)
        root.localToWorld(s.pos)
        root.localToWorld(s.focus)
      }
      s.bokeh = 2.4
      s.range = 1.3
      s.arc = 0
      s.shift = wide ? 0.16 : 0
    }

    // recognition: face to face, just off the front pole
    const face = shots[T + P + 1]
    face.pos.set(2.4, 0.55, 3.7)
    face.focus.set(1.35, 0.3, 0.85)
    root.localToWorld(face.pos)
    root.localToWorld(face.focus)
    if (rig.mobile) face.pos.sub(face.focus).multiplyScalar(1.4).add(face.focus)
    face.bokeh = 3.2
    face.range = 1.5
    face.arc = 0.6
    face.shift = wide ? 0.18 : 0

    // contact: framed like the hero (the cell above, the words below), seen
    // from lower and to the left so the ending is not a copy of the opening
    const end = shots[T + P + 2]
    end.pos.set(-1.6, -0.5, 9.4 * (rig.mobile ? 1.75 : 1))
    if (rig.mobile) end.focus.set(-0.3, -1.9, 0)
    else end.focus.set(0.5, -1.15, 0)
    end.bokeh = 1.6
    end.range = 3.6
    end.arc = 0.6
    end.shift = 0
  }

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20)
    updateShots()

    // ease the scroll index: fast enough to feel attached, slow enough to glide
    const ease = 1 - Math.pow(rig.reduced ? 0.0001 : 0.05, dt)
    sSmooth.current += (rig.sTarget - sSmooth.current) * ease
    rig.s = sSmooth.current

    const last = shots.length - 1
    const x = THREE.MathUtils.clamp(rig.s + 1, 0, last)
    const i = Math.min(Math.floor(x), last - 1)
    const f = x - i
    const A = shots[i]
    const B = shots[i + 1]
    const e = f * f * (3 - 2 * f)

    // position on an arc that swings away from the bacterium
    v.pos.lerpVectors(A.pos, B.pos, e)
    const arc = A.arc * Math.sin(Math.PI * e)
    if (arc > 0) {
      v.out.copy(v.pos).sub(v.center)
      if (v.out.lengthSq() < 1e-4) v.out.set(0, 0, 1)
      v.pos.addScaledVector(v.out.normalize(), arc)
    }
    focus.lerpVectors(A.focus, B.focus, e)
    dof.bokeh = THREE.MathUtils.lerp(A.bokeh, B.bokeh, e)
    dof.range = THREE.MathUtils.lerp(A.range, B.range, e)
    // the blur opens up mid-flight, like a camera racking focus
    dof.bokeh += Math.sin(Math.PI * e) * 1.4
    const shift = THREE.MathUtils.lerp(A.shift, B.shift, e)
    // On a phone the text fills the lower part of the screen, so lift every
    // subject into the top third instead of pushing it sideways.
    // ...except the upright first and last shots, which are already framed for it
    const ends = THREE.MathUtils.clamp(1 - (rig.s + 1) / 0.65, 0, 1) + THREE.MathUtils.clamp((rig.s - (T + P + 0.35)) / 0.65, 0, 1)
    rig.upright = rig.mobile ? THREE.MathUtils.smoothstep(Math.min(1, ends), 0, 1) : 0
    const lift = rig.mobile ? 0.17 * (1 - rig.upright) : 0

    // orientation: look at the focus, then slide sideways for framing
    v.m.lookAt(v.pos, focus, camera.up)
    v.q.setFromRotationMatrix(v.m)
    camQuat.current.slerp(v.q, 1 - Math.pow(0.0005, dt))
    const dist = v.pos.distanceTo(focus)
    v.right.set(1, 0, 0).applyQuaternion(camQuat.current)
    v.pos.addScaledVector(v.right, shift * dist)
    v.out.set(0, 1, 0).applyQuaternion(camQuat.current)
    v.pos.addScaledVector(v.out, -lift * dist)

    // mouse parallax: orbit a few degrees around the focus point
    const target = rig.pointerSeen && !rig.mobile ? rig.pointer : new THREE.Vector2()
    mouse.current.x += (target.x - mouse.current.x) * (1 - Math.pow(0.08, dt))
    mouse.current.y += (target.y - mouse.current.y) * (1 - Math.pow(0.08, dt))
    const amt = THREE.MathUtils.degToRad(rig.reduced ? 0 : 3.2)
    v.e.set(-mouse.current.y * amt, -mouse.current.x * amt, 0)
    v.para.setFromEuler(v.e)
    v.look.copy(v.pos).sub(focus).applyQuaternion(v.para).add(focus)

    // never hand the renderer a broken transform: one NaN blacks out every pass after it
    if (!Number.isFinite(v.look.x + v.look.y + v.look.z)) return
    camera.position.copy(v.look)
    camera.quaternion.multiplyQuaternions(v.para, camQuat.current)

    // microscope readout: magnification and a 0.5 µm scale bar at the focus distance
    const d = camera.position.distanceTo(focus)
    const fov = THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov)
    const pxPerUnit = size.height / (2 * d * Math.tan(fov / 2))
    rig.magnification = Math.round(36000 / Math.max(d, 0.25) / 50) * 50
    rig.scaleBarPx = THREE.MathUtils.clamp(pxPerUnit * 1.0, 18, 220)
  })

  return null
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as { __cam: unknown }).__cam = { focus, dof }
}
