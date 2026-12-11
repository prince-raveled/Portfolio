import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Decal } from '@react-three/drei'
import * as THREE from 'three'
import { rig, handles } from '../rig'
import { TIMELINE } from '../data/content'
import { makeStickerTexture } from './stickerTexture'
import { look } from './look'
import { InnerMembrane, Ribosomes, Polysomes, Granules, Plasmids, Cytoplasm, Motor, CellWall, Porins, ReceptorArrays, ZRing, Proteins, lumpy } from './Organelles'

/*
 * A rod-shaped gut bacterium, built from code, that reacts to the reader.
 *
 * Layers, outside in: vinyl stickers (one per timeline entry), hair-like pili,
 * a refracting membrane, and inside it a supercoiled chromosome, drifting
 * ribosomes and two plasmid rings. Flagella corkscrew from the rear pole.
 *
 * Interaction:
 *   pointer over the body  → the membrane dents and the pili bristle there
 *   click / tap the body   → a jelly squish, a ripple, a happy squint
 *   pointer anywhere       → eyes track it from any camera angle, crossing up close
 *   scroll speed           → flagella beat faster, the body leans into the motion
 *   hover / click a sticker→ it lights up / the page scrolls to that entry
 */

import { HALF, R, mulberry, surfaceAt, insideBody } from './cell'
export { HALF, R, mulberry, surfaceAt, insideBody }

function surfacePoint(u: number, v: number) {
  const total = 2 * HALF + Math.PI * R
  const s = u * total
  const theta = v * Math.PI * 2
  let x: number
  if (s < (Math.PI * R) / 2) x = -HALF - R * Math.cos(s / R)
  else if (s < (Math.PI * R) / 2 + 2 * HALF) x = -HALF + (s - (Math.PI * R) / 2)
  else x = HALF + R * Math.sin((s - (Math.PI * R) / 2 - 2 * HALF) / R)
  return surfaceAt(x, theta)
}

/** Sticker footprints on the surface, so nothing else is planted on top of them. */
const STICKER_SPOTS = TIMELINE.map((e) => ({ pos: surfaceAt(e.sticker.x, e.sticker.theta).pos, r: e.sticker.size * 0.62 + 0.06 }))

/** Like surfacePoint, but a spot that falls on a sticker steps along to the
 *  next clear patch of membrane instead: moved, never dropped, so the surface
 *  keeps its density and every sticker stays readable. */
function clearSurfacePoint(u: number, v: number) {
  for (let i = 0; i < 40; i++) {
    const s = surfacePoint(u, v)
    if (!STICKER_SPOTS.some((k) => s.pos.distanceTo(k.pos) < k.r)) return s
    u = (u + 0.0618) % 1
    v = (v + 0.1382) % 1
  }
  return surfacePoint(u, v)
}

/* ------------------------------------------------------------------ membrane */

function useBodyGeometry() {
  return useMemo(() => {
    const g = new THREE.CapsuleGeometry(R, HALF * 2, 48, 112)
    g.rotateZ(Math.PI / 2)
    const p = g.attributes.position as THREE.BufferAttribute
    const n = g.attributes.normal as THREE.BufferAttribute
    const original = (n.array as Float32Array).slice()
    const v = new THREE.Vector3()
    const nn = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      nn.fromBufferAttribute(n, i)
      const d =
        0.03 * Math.sin(v.x * 2.1 + v.y * 1.3) +
        0.022 * Math.sin(v.z * 3.2 - v.x * 1.7) +
        0.01 * Math.sin(v.y * 7.0 + v.z * 5.0)
      v.addScaledVector(nn, d)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    // The poles are fans of zero-area triangles, so recomputed normals there can
    // come out zero-length; normalising one in the shader gives NaN, and a
    // single NaN pixel blacks out every post-processing pass after it. Fall back
    // to the capsule's own analytic normal wherever that happens.
    for (let i = 0; i < n.count; i++) {
      nn.fromBufferAttribute(n, i)
      const len = nn.length()
      if (!(len > 0.5) || !Number.isFinite(len)) {
        n.setXYZ(i, original[i * 3], original[i * 3 + 1], original[i * 3 + 2])
      } else {
        nn.divideScalar(len)
        n.setXYZ(i, nn.x, nn.y, nn.z)
      }
    }
    n.needsUpdate = true
    return g
  }, [])
}

type MembraneUniforms = {
  uTime: { value: number }
  uHit: { value: THREE.Vector3 }
  uDent: { value: number }
  uRipple: { value: number }
  uRippleAt: { value: THREE.Vector3 }
}

/**
 * What the membrane refracts is rendered at this fraction of the screen size
 * (see App, renderer.transmissionResolutionScale): a quarter of the pixels.
 * The membrane already reads that image blurred, about one mip level down, so
 * the sampling below is shifted by the same amount to keep it looking alike.
 */
export const transmissionScale = { value: 0.5 }

const TRANSMISSION_LOD = 'float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );'

function useMembraneMaterial(uniforms: MembraneUniforms) {
  return useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: '#c6efd7',
      transmission: 0.95,
      thickness: 0.6,
      // Never fully glossy: a near-zero roughness makes a specular peak large
      // enough to overflow the half-float buffers, and the blur spreads the
      // resulting NaN across the whole frame (it showed as a black screen).
      roughness: 0.12,
      ior: 1.33,
      attenuationColor: new THREE.Color('#6fbf93'),
      attenuationDistance: 3.5,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      sheen: 0.6,
      sheenColor: new THREE.Color('#e9fff1'),
      sheenRoughness: 0.4,
      specularIntensity: 0.6,
    })
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, { uTransScale: transmissionScale })
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime; uniform vec3 uHit; uniform float uDent;
           uniform float uRipple; uniform vec3 uRippleAt;
           varying vec3 vObj;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float dh = distance(position, uHit);
           float dent = uDent * 0.17 * exp(-dh * dh * 4.5);
           float dr = distance(position, uRippleAt);
           float ripple = uRipple * 0.07 * sin(dr * 11.0 - uTime * 10.0) * exp(-dr * 1.2);
           float breathe = 0.014 * sin(uTime * 1.3 + position.x * 1.7);
           transformed += objectNormal * (-dent + ripple + breathe);
           vObj = position;`,
        )
      // A living membrane is never smooth: a fine organic relief (lipid rafts,
      // embedded proteins) bends the light and the refraction, and a faint
      // mottle breaks up the flat colour.
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <transmission_pars_fragment>',
          THREE.ShaderChunk.transmission_pars_fragment.replace(
            TRANSMISSION_LOD,
            // the blur the full-size image would get, measured in full-size mip levels
            'float lod = log2( transmissionSamplerSize.x / uTransScale ) * applyIorToRoughness( roughness, ior ) + log2( uTransScale );',
          ),
        )
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTransScale;
           varying vec3 vObj;
           float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
           float vnoise(vec3 x){
             vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
             return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
                        mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
           }
           float fbm(vec3 p){ return 0.6 * vnoise(p) + 0.3 * vnoise(p * 2.13) + 0.1 * vnoise(p * 4.7); }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float mottle = fbm(vObj * 3.2);
           diffuseColor.rgb *= 0.9 + 0.2 * mottle;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
           {
             vec3 q = vObj * 14.0;
             float e = 0.35;
             float c0 = fbm(q);
             vec3 g = vec3(fbm(q + vec3(e,0,0)) - c0, fbm(q + vec3(0,e,0)) - c0, fbm(q + vec3(0,0,e)) - c0) / e;
             normal = normalize(normal - mat3(viewMatrix) * g * 0.06); // view-space approximation: the cell barely rotates
           }`,
        )
    }
    return m
  }, [uniforms])
}

function RimGlow({ geometry }: { geometry: THREE.BufferGeometry }) {
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color('#eafff2') }, uStrength: { value: 0.4 } }), [])
  useFrame(() => {
    uniforms.uColor.value.copy(look.rim)
    uniforms.uStrength.value = look.rimStrength
  })
  return (
    <mesh geometry={geometry} scale={1.02} raycast={() => null}>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`}
        fragmentShader={`uniform vec3 uColor; uniform float uStrength; varying vec3 vN; varying vec3 vV;
          void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 4.0); gl_FragColor = vec4(uColor * f * uStrength, min(1.0, f * uStrength)); }`}
      />
    </mesh>
  )
}

/** Seen only from inside the cell: a green cytoplasm haze on the inner wall. */
function InnerWall({ geometry, visible }: { geometry: THREE.BufferGeometry; visible: React.MutableRefObject<boolean> }) {
  const ref = useRef<THREE.Mesh>(null!)
  useFrame(() => {
    ref.current.visible = visible.current
    ;(ref.current.material as THREE.MeshBasicMaterial).color.copy(look.innerWall)
  })
  return (
    <mesh ref={ref} geometry={geometry} scale={0.995} raycast={() => null}>
      <meshBasicMaterial color="#9fd9b3" side={THREE.BackSide} transparent opacity={0.55} depthWrite={false} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ insides */

function Nucleoid({ inside }: { inside: React.MutableRefObject<boolean> }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null!)
  useFrame((_, dt) => {
    mat.current.color.copy(look.dna)
    mat.current.emissive.copy(look.dnaGlow)
    mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, look.dnaGlowStrength * (inside.current ? 0.4 : 1), 4, dt)
  })
  const { geo, spine, beads } = useMemo(() => {
    const rand = mulberry(7)
    const base: THREE.Vector3[] = []
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      base.push(
        new THREE.Vector3(
          Math.cos(a) * (HALF + 0.15) + (rand() - 0.5) * 0.5,
          Math.sin(a * 2) * 0.22 + (rand() - 0.5) * 0.25,
          Math.sin(a) * 0.3 + (rand() - 0.5) * 0.25,
        ),
      )
    }
    const spine = new THREE.CatmullRomCurve3(base, true, 'centripetal')
    const N = 3200
    const frames = spine.computeFrenetFrames(N, true)
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < N; i++) {
      const t = i / N
      const p = spine.getPointAt(t)
      const ang = t * Math.PI * 2 * 140
      const r = 0.07 + 0.025 * Math.sin(t * Math.PI * 2 * 9)
      p.addScaledVector(frames.normals[i], Math.cos(ang) * r).addScaledVector(frames.binormals[i], Math.sin(ang) * r)
      pts.push(p)
    }
    // nucleoid-associated proteins (HU, H-NS) bound along the strand
    const beads = pts.filter((_, i) => i % 11 === 0)
    return { geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 7000, 0.011, 7, true), spine, beads }
  }, [])
  useEffect(() => {
    handles.spine = spine
  }, [spine])
  const beadRef = useRef<THREE.InstancedMesh>(null!)
  const beadMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.5 }), [])
  const beadGeo = useMemo(() => lumpy(0.017, 2.2, 0.3), [])
  useEffect(() => {
    const m = new THREE.Matrix4()
    beads.forEach((p, i) => beadRef.current.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
    beadRef.current.instanceMatrix.needsUpdate = true
  }, [beads])
  useFrame(() => {
    beadMat.color.copy(look.dnaBead)
    beadMat.emissive.copy(look.dnaGlow).multiplyScalar(0.25)
  })
  return (
    <>
    <instancedMesh ref={beadRef} args={[beadGeo, beadMat, beads.length]} raycast={() => null} />
    <mesh geometry={geo} raycast={() => null}>
      <meshStandardMaterial ref={mat} color="#ffb38a" emissive="#ff7a4d" emissiveIntensity={1.15} roughness={0.35} />
    </mesh>
    </>
  )
}

/* ------------------------------------------------------------------ surface */

function Pili({ count = 320, hit, dent }: { count?: number; hit: THREE.Vector3; dent: React.MutableRefObject<number> }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const data = useMemo(() => {
    const rand = mulberry(23)
    const up = new THREE.Vector3(0, 1, 0)
    return Array.from({ length: count }, () => {
      const { pos, nrm } = clearSurfacePoint(rand(), rand())
      return {
        pos,
        nrm,
        len: 0.05 + rand() * 0.09,
        phase: rand() * Math.PI * 2,
        q: new THREE.Quaternion().setFromUnitVectors(up, nrm),
        axis: new THREE.Vector3(Math.sin(rand() * 6.28), 0, Math.cos(rand() * 6.28)).normalize(),
      }
    })
  }, [count])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const sway = useMemo(() => new THREE.Quaternion(), [])
  const qq = useMemo(() => new THREE.Quaternion(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  const mat = useRef<THREE.MeshStandardMaterial>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    mat.current.color.copy(look.pili)
    for (let i = 0; i < data.length; i++) {
      const d = data[i]
      const near = dent.current * Math.exp(-d.pos.distanceToSquared(hit) * 5)
      const len = d.len * (1 + 1.8 * near)
      sway.setFromAxisAngle(d.axis, Math.sin(t * 1.6 + d.phase) * (0.18 + 0.5 * near))
      qq.copy(d.q).multiply(sway)
      p.copy(d.pos).addScaledVector(d.nrm, len / 2 - 0.02)
      s.set(1, len, 1)
      m.compose(p, qq, s)
      ref.current.setMatrixAt(i, m)
    }
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} raycast={() => null}>
      <cylinderGeometry args={[0.0025, 0.006, 1, 5]} />
      <meshStandardMaterial ref={mat} color="#9fd8b5" roughness={0.5} transparent opacity={0.75} />
    </instancedMesh>
  )
}

function Flagellum({ rot, phase, beat }: { rot: [number, number, number]; phase: number; beat: React.MutableRefObject<{ phase: number; amp: number }> }) {
  const length = 5.2
  const geo = useMemo(() => {
    const curve = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-length, 0, 0))
    return new THREE.TubeGeometry(curve as unknown as THREE.Curve<THREE.Vector3>, 280, 0.032, 8, false)
  }, [])
  const uniforms = useMemo(() => ({ uBeat: { value: 0 }, uAmp: { value: 0.32 }, uPhase: { value: phase }, uLen: { value: length } }), [phase])
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#7fc79c', roughness: 0.35 })
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uBeat; uniform float uAmp; uniform float uPhase; uniform float uLen;\nvarying float vFx;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float s = clamp(-position.x / uLen, 0.0, 1.0);
           float amp = uAmp * smoothstep(0.0, 0.3, s) * (1.0 - 0.25 * s);
           float a = -position.x * 2.4 - uBeat + uPhase;
           vFx = position.x;
           transformed.yz = position.yz * (1.0 - 0.7 * s);
           transformed.y += amp * sin(a);
           transformed.z += amp * cos(a);`,
        )
      // flagellin: the filament is a helix of protein subunits, so it bands
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFx;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.8 + 0.2 * (0.5 + 0.5 * sin(vFx * 70.0));')
    }
    return m
  }, [uniforms])
  useFrame(() => {
    material.color.copy(look.flagella)
    material.emissive.copy(look.flagella).multiplyScalar(look.membraneGlowStrength * 2)
    uniforms.uBeat.value = beat.current.phase
    uniforms.uAmp.value = beat.current.amp
  })
  return (
    <group rotation={rot} position={[-HALF - R + 0.15, 0, 0]}>
      <mesh geometry={geo} material={material} raycast={() => null} />
      <group position={[0.06, 0, 0]}>
        <Motor />
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ face */

type EyeHandle = { group: THREE.Group; pupil: THREE.Group; side: number }

function Eye({ x, theta, side, register }: { x: number; theta: number; side: number; register: (h: EyeHandle) => void }) {
  const place = useMemo(() => surfaceAt(x, theta, -0.04), [x, theta])
  const group = useRef<THREE.Group>(null!)
  const pupil = useRef<THREE.Group>(null!)
  useEffect(() => register({ group: group.current, pupil: pupil.current, side }), [register, side])
  return (
    <group position={place.pos} quaternion={place.quat}>
      <group ref={group}>
        <mesh scale={[1, 1.12, 0.62]} raycast={() => null}>
          <sphereGeometry args={[0.27, 48, 48]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.18} clearcoat={1} clearcoatRoughness={0.14} transparent opacity={1} />
        </mesh>
        <group ref={pupil}>
          <mesh position={[0, 0, 0.12]} scale={[1, 1.1, 0.5]} raycast={() => null}>
            <sphereGeometry args={[0.15, 40, 40]} />
            <meshPhysicalMaterial color="#14161c" roughness={0.16} clearcoat={1} clearcoatRoughness={0.14} transparent opacity={1} />
          </mesh>
          <mesh position={[0.05, 0.07, 0.2]} raycast={() => null}>
            <sphereGeometry args={[0.042, 20, 20]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={1} />
          </mesh>
          <mesh position={[-0.04, -0.05, 0.2]} raycast={() => null}>
            <sphereGeometry args={[0.018, 16, 16]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={1} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

function Cheek({ x, theta, glow }: { x: number; theta: number; glow: React.MutableRefObject<number> }) {
  // lifted clear of the membrane's breathing (up to ~0.03 out), or it flickers through
  const place = useMemo(() => surfaceAt(x, theta, 0.05), [x, theta])
  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  useFrame(() => {
    mat.current.color.copy(look.cheeks)
    mat.current.opacity = 0.45 + glow.current * 0.4
  })
  return (
    <mesh position={place.pos} quaternion={place.quat} raycast={() => null}>
      <circleGeometry args={[0.13, 32]} />
      <meshBasicMaterial ref={mat} color="#ff8fa6" transparent opacity={0.45} depthWrite={false} polygonOffset polygonOffsetFactor={-6} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ stickers */

/** Stickers sit flat on the undisplaced surface, but the membrane breathes and
 *  ripples in its vertex shader; lift them clear of that so it never pokes
 *  through and breaks a sticker into shards. */
function liftDecal(shader: { vertexShader: string }) {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\n transformed += objectNormal * 0.035;',
  )
}

function Stickers({ registerDecal }: { registerDecal: (i: number, m: THREE.Mesh | null) => void }) {
  const placed = useMemo(
    () =>
      TIMELINE.map((e) => {
        const st = e.sticker
        const { pos, quat } = surfaceAt(st.x, st.theta)
        const q = quat.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), st.tilt))
        return { st, pos, rot: new THREE.Euler().setFromQuaternion(q), map: makeStickerTexture(st) }
      }),
    [],
  )
  return (
    <>
      {placed.map((p, i) => (
        <Decal
          key={i}
          ref={(m: THREE.Mesh | null) => registerDecal(i, m)}
          position={p.pos}
          rotation={p.rot}
          scale={[p.st.size, p.st.size, 0.5]}
        >
          <meshPhysicalMaterial
            map={p.map}
            transparent
            alphaTest={0.02}
            roughness={0.32}
            clearcoat={1}
            clearcoatRoughness={0.18}
            emissive="#ffffff"
            emissiveMap={p.map}
            emissiveIntensity={0}
            polygonOffset
            polygonOffsetFactor={-8}
            depthWrite={false}
            onBeforeCompile={liftDecal}
          />
        </Decal>
      ))}
    </>
  )
}

/** Invisible anchors the camera rig reads: each sticker's centre and a viewpoint
 *  out along its normal. */
function StickerAnchors() {
  const anchors = useRef<THREE.Object3D[]>([])
  const mounts = useRef<THREE.Object3D[]>([])
  const placed = useMemo(() => TIMELINE.map((e) => ({ ...surfaceAt(e.sticker.x, e.sticker.theta), size: e.sticker.size })), [])
  useEffect(() => {
    handles.stickers = anchors.current.map((anchor, i) => ({ anchor, mount: mounts.current[i] }))
  }, [])
  return (
    <>
      {placed.map((p, i) => (
        <group key={i} position={p.pos} quaternion={p.quat}>
          <object3D ref={(o) => void (o && (anchors.current[i] = o))} />
          <object3D position={[0, 0.06, 1.15 + p.size * 0.55]} ref={(o) => void (o && (mounts.current[i] = o))} />
        </group>
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ assembly */

export function Bacterium() {
  const body = useBodyGeometry()
  const root = useRef<THREE.Group>(null!)
  const jelly = useRef<THREE.Group>(null!)
  const bodyMesh = useRef<THREE.Mesh>(null!)
  const { camera } = useThree()

  const uniforms = useMemo<MembraneUniforms>(
    () => ({
      uTime: { value: 0 },
      uHit: { value: new THREE.Vector3(99, 99, 99) },
      uDent: { value: 0 },
      uRipple: { value: 0 },
      uRippleAt: { value: new THREE.Vector3() },
    }),
    [],
  )
  const membrane = useMembraneMaterial(uniforms)

  const hitLocal = useMemo(() => new THREE.Vector3(99, 99, 99), [])
  const dent = useRef(0)
  const cheekGlow = useRef(0)
  const inside = useRef(false)
  const beat = useRef({ phase: 0, amp: 0.32 })
  const squish = useRef({ x: 0, v: 0 })
  const aim = useRef({ yaw: 0, pitch: 0, lean: 0 })
  const blink = useRef({ next: 2.5, t: -1 })
  const happy = useRef(0)
  const eyes = useRef<EyeHandle[]>([])
  const decals = useRef<(THREE.Mesh | null)[]>([])
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const camLocal = useMemo(() => new THREE.Vector3(), [])

  const registerEye = useMemo(
    () => (h: EyeHandle) => {
      if (!eyes.current.find((e) => e.group === h.group)) eyes.current.push(h)
    },
    [],
  )
  const registerDecal = useMemo(() => (i: number, m: THREE.Mesh | null) => void (decals.current[i] = m), [])

  useEffect(() => {
    handles.root = root.current
    handles.body = bodyMesh.current
  }, [])

  // poke on press over the body; jump to the timeline entry under a sticker
  useEffect(() => {
    const onDown = () => {
      if (rig.hoveredSticker >= 0) {
        const target = document.querySelectorAll<HTMLElement>('[data-shot]')[rig.hoveredSticker]
        if (target) rig.scrollTo(target)
      }
      if (rig.overBody) rig.poke = true
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [])

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20)
    const t = clock.elapsedTime
    uniforms.uTime.value = t
    membrane.color.copy(look.membrane)
    membrane.attenuationColor.copy(look.atten)
    membrane.sheenColor.copy(look.sheen)
    membrane.transmission = look.transmission
    membrane.emissive.copy(look.membraneGlow).multiplyScalar(look.membraneGlowStrength)

    // --- camera inside? show the inner wall, stop poking
    camLocal.copy(camera.position)
    root.current.worldToLocal(camLocal)
    inside.current = insideBody(camLocal, 0.99)
    rig.inside = inside.current

    // --- pointer ray: membrane dent, sticker hover
    let overBody = false
    rig.hoveredSticker = -1
    if (rig.pointerSeen && !rig.mobile && !rig.overUI && !inside.current) {
      raycaster.setFromCamera(rig.pointer, camera)
      const live = decals.current.filter(Boolean) as THREE.Mesh[]
      const decalHits = raycaster.intersectObjects(live, false)
      if (decalHits.length) rig.hoveredSticker = decals.current.indexOf(decalHits[0].object as THREE.Mesh)
      const hits = raycaster.intersectObject(bodyMesh.current, false)
      if (hits.length) {
        overBody = true
        hitLocal.copy(bodyMesh.current.worldToLocal(tmp.copy(hits[0].point)))
      }
    }
    rig.overBody = overBody
    const cursor = rig.hoveredSticker >= 0 ? 'pointer' : overBody ? 'grab' : ''
    if (document.body.style.cursor !== cursor) document.body.style.cursor = cursor
    dent.current = THREE.MathUtils.damp(dent.current, overBody ? 1 : 0, 9, dt)
    uniforms.uDent.value = dent.current
    uniforms.uHit.value.copy(hitLocal)

    decals.current.forEach((m, i) => {
      if (!m) return
      // stickers belong to the outside; seen from inside the cell they are clutter
      m.visible = !inside.current
      const mat = m.material as THREE.MeshPhysicalMaterial
      mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, i === rig.hoveredSticker ? 0.35 : 0, 10, dt)
    })

    // --- poke: squish spring, ripple, happy squint
    if (rig.poke) {
      rig.poke = false
      squish.current.v += 5.5
      uniforms.uRipple.value = 1
      uniforms.uRippleAt.value.copy(hitLocal)
      happy.current = 1
      beat.current.amp = 0.6
    }
    const sq = squish.current
    sq.v += (-90 * sq.x - 7 * sq.v) * dt
    sq.x += sq.v * dt
    jelly.current.scale.set(1 + sq.x * 0.1, 1 - sq.x * 0.07, 1 - sq.x * 0.07)
    uniforms.uRipple.value = Math.max(0, uniforms.uRipple.value - dt * 0.7)
    happy.current = Math.max(0, happy.current - dt * 1.4)
    cheekGlow.current = THREE.MathUtils.damp(cheekGlow.current, Math.max(happy.current, dent.current * 0.5), 6, dt)

    // --- scroll speed: flagella beat and lean
    const speed = Math.min(1, Math.abs(rig.velocity) / 1600)
    beat.current.phase += dt * (rig.reduced ? 3 : 6 + speed * 16)
    beat.current.amp = THREE.MathUtils.damp(beat.current.amp, 0.3 + speed * 0.12, 3, dt)

    // --- body follows the pointer a little, bobs, leans into scroll
    const px = rig.pointerSeen ? rig.pointer.x : 0
    const py = rig.pointerSeen ? rig.pointer.y : 0
    const L = aim.current
    L.yaw = THREE.MathUtils.damp(L.yaw, px * 0.16, 2.5, dt)
    L.pitch = THREE.MathUtils.damp(L.pitch, -py * 0.1, 2.5, dt)
    L.lean = THREE.MathUtils.damp(L.lean, THREE.MathUtils.clamp(rig.velocity / 4000, -0.12, 0.12), 3, dt)
    root.current.position.y = Math.sin(t * 0.8) * 0.07
    // on a phone the cell stands up on the first and last screens (rig.upright)
    root.current.rotation.set(L.pitch + L.lean, -0.35 + L.yaw + Math.sin(t * 0.3) * 0.04, Math.sin(t * 0.5) * 0.035 + rig.upright * 1.3)

    // --- eyes: aim at the pointer in screen space, cross when it comes close
    const b = blink.current
    if (b.t < 0 && t > b.next) b.t = 0
    let lid = 1
    if (b.t >= 0) {
      b.t += dt
      lid = 1 - Math.sin(Math.min(1, b.t / 0.16) * Math.PI)
      if (b.t > 0.16) {
        b.t = -1
        b.next = t + 2.2 + Math.random() * 3.5
      }
    }
    const squint = 1 - happy.current * 0.6
    let ax = 0
    let ay = 0
    for (const e of eyes.current) {
      e.group.getWorldPosition(tmp).project(camera)
      ax += tmp.x
      ay += tmp.y
    }
    if (eyes.current.length) {
      ax /= eyes.current.length
      ay /= eyes.current.length
    }
    const mx = (rig.pointerSeen ? rig.pointer.x : 0) - ax
    const my = (rig.pointerSeen ? rig.pointer.y : -0.2) - ay
    const close = THREE.MathUtils.clamp(1 - Math.hypot(mx, my) / 0.22, 0, 1)
    for (const e of eyes.current) {
      const yaw = THREE.MathUtils.clamp(mx * 1.3, -0.6, 0.6) - e.side * close * 0.5
      const pitch = THREE.MathUtils.clamp(-my * 1.1, -0.5, 0.5)
      e.pupil.rotation.y = THREE.MathUtils.damp(e.pupil.rotation.y, yaw, 14, dt)
      e.pupil.rotation.x = THREE.MathUtils.damp(e.pupil.rotation.x, pitch, 14, dt)
      e.group.scale.y = Math.max(0.08, lid * squint)
    }
  })

  const flagella = useMemo(
    () =>
      [
        { phase: 0, rot: [0, 0.18, 0.12] },
        { phase: 1.7, rot: [0, -0.2, -0.08] },
        { phase: 3.1, rot: [0.4, 0.05, 0.22] },
        { phase: 4.6, rot: [-0.3, -0.1, -0.2] },
      ] as { phase: number; rot: [number, number, number] }[],
    [],
  )

  return (
    <group ref={root}>
      <group ref={jelly}>
        <mesh ref={bodyMesh} geometry={body} material={membrane}>
          <Stickers registerDecal={registerDecal} />
        </mesh>
        <RimGlow geometry={body} />
        <InnerWall geometry={body} visible={inside} />
        <CellWall geometry={body} />
        <InnerMembrane geometry={body} />
        <ReceptorArrays />
        <ZRing />
        <Proteins scale={rig.mobile ? 0.5 : 1} />
        <Nucleoid inside={inside} />
        <Ribosomes />
        <Polysomes />
        <Granules />
        <Plasmids />
        <Cytoplasm count={rig.mobile ? 700 : 1500} />
        <Pili hit={hitLocal} dent={dent} />
        <Porins count={rig.mobile ? 350 : 650} place={clearSurfacePoint} />
        {flagella.map((f, i) => (
          <Flagellum key={i} phase={f.phase} rot={f.rot} beat={beat} />
        ))}
        <Eye x={1.0} theta={1.22} side={-1} register={registerEye} />
        <Eye x={1.72} theta={1.22} side={1} register={registerEye} />
        <Cheek x={0.8} theta={1.78} glow={cheekGlow} />
        <Cheek x={1.98} theta={1.78} glow={cheekGlow} />
        <StickerAnchors />
      </group>
    </group>
  )
}
