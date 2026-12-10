import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useThree } from '@react-three/fiber'
import { handles } from '../rig'
import { HALF, mulberry, insideBody } from './cell'
import { look } from './look'

/*
 * The cell's interior, beyond the chromosome. Everything here is opaque on
 * purpose: three.js renders only opaque objects into the buffer a refracting
 * (transmissive) material samples, so anything transparent inside the
 * membrane would simply vanish when seen from outside.
 */

/** The inner (cytoplasmic) membrane of a Gram-negative envelope, drawn as a thin
 *  bright line at its silhouette. Opaque with a discard, not transparent, so it
 *  still shows through the outer membrane. */
export function InnerMembrane({ geometry }: { geometry: THREE.BufferGeometry }) {
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color() } }), [])
  useFrame(() => uniforms.uColor.value.copy(look.innerMembrane))
  return (
    <mesh geometry={geometry} scale={0.92} raycast={() => null}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`}
        fragmentShader={`uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
          void main(){
            float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
            if (f < 0.82) discard;
            gl_FragColor = vec4(uColor * (0.55 + (f - 0.82) * 3.0), 1.0);
          }`}
      />
    </mesh>
  )
}

/** Ribosomes as their two subunits (large + small), drifting a little. */
export function Ribosomes({ count = 190 }) {
  const large = useRef<THREE.InstancedMesh>(null!)
  const small = useRef<THREE.InstancedMesh>(null!)
  const seeds = useMemo(() => {
    const rand = mulberry(11)
    const out: { p: THREE.Vector3; s: number; ph: number; off: THREE.Vector3 }[] = []
    while (out.length < count) {
      const p = new THREE.Vector3((rand() * 2 - 1) * (HALF + 0.7), (rand() * 2 - 1) * 0.75, (rand() * 2 - 1) * 0.75)
      if (!insideBody(p, 0.72)) continue
      const off = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(0.024)
      out.push({ p, s: 0.7 + rand() * 0.6, ph: rand() * Math.PI * 2, off })
    }
    return out
  }, [count])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  const geoL = useMemo(() => lumpy(0.022, 5.3, 0.35), [])
  const geoS = useMemo(() => lumpy(0.015, 8.1, 0.35), [])
  const matL = useRef<THREE.MeshStandardMaterial>(null!)
  const matS = useRef<THREE.MeshStandardMaterial>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    matL.current.color.copy(look.ribo)
    matL.current.emissive.copy(look.ribo)
    matS.current.color.copy(look.ribo)
    matS.current.emissive.copy(look.ribo)
    seeds.forEach((d, i) => {
      v.set(
        d.p.x + Math.sin(t * 0.7 + d.ph) * 0.04,
        d.p.y + Math.cos(t * 0.9 + d.ph * 1.3) * 0.035,
        d.p.z + Math.sin(t * 0.6 + d.ph * 0.7) * 0.035,
      )
      sc.setScalar(d.s)
      m.compose(v, q, sc)
      large.current.setMatrixAt(i, m)
      v.addScaledVector(d.off, d.s)
      m.compose(v, q, sc)
      small.current.setMatrixAt(i, m)
    })
    large.current.instanceMatrix.needsUpdate = true
    small.current.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <instancedMesh ref={large} args={[geoL, undefined, count]} raycast={() => null}>
        <meshStandardMaterial ref={matL} roughness={0.6} emissiveIntensity={0.45} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={small} args={[geoS, undefined, count]} raycast={() => null}>
        <meshStandardMaterial ref={matS} roughness={0.6} emissiveIntensity={0.35} toneMapped={false} />
      </instancedMesh>
    </>
  )
}

/** Polysomes: strands of messenger RNA with ribosomes threaded along them,
 *  translating near the chromosome. */
export function Polysomes() {
  const data = useMemo(() => {
    const rand = mulberry(41)
    return Array.from({ length: 4 }, () => {
      const start = new THREE.Vector3()
      do {
        start.set((rand() * 2 - 1) * (HALF + 0.3), (rand() * 2 - 1) * 0.55, (rand() * 2 - 1) * 0.55)
      } while (!insideBody(start, 0.6))
      const pts = [start.clone()]
      for (let i = 0; i < 6; i++) {
        const next = pts[pts.length - 1].clone().add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.22))
        if (insideBody(next, 0.7)) pts.push(next)
      }
      const curve = new THREE.CatmullRomCurve3(pts)
      const n = Math.max(3, Math.round(curve.getLength() / 0.07))
      const beads: THREE.Vector3[] = Array.from({ length: n }, (_, k) => curve.getPointAt(k / (n - 1)))
      return { tube: new THREE.TubeGeometry(curve, 60, 0.0065, 5, false), beads }
    })
  }, [])
  const allBeads = useMemo(() => data.flatMap((d) => d.beads), [data])
  const beadRef = useRef<THREE.InstancedMesh>(null!)
  const strand = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.5, emissiveIntensity: 0.5 }), [])
  const bead = useRef<THREE.MeshStandardMaterial>(null!)
  const group = useRef<THREE.Group>(null!)
  useMemo(() => {
    requestAnimationFrame(() => {
      if (!beadRef.current) return
      const m = new THREE.Matrix4()
      allBeads.forEach((p, i) => beadRef.current.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
      beadRef.current.instanceMatrix.needsUpdate = true
    })
  }, [allBeads])
  useFrame(({ clock }) => {
    strand.color.copy(look.mrna)
    strand.emissive.copy(look.mrna)
    bead.current.color.copy(look.ribo)
    bead.current.emissive.copy(look.ribo)
    group.current.rotation.x = Math.sin(clock.elapsedTime * 0.25) * 0.04
  })
  return (
    <group ref={group}>
      {data.map((d, i) => (
        <mesh key={i} geometry={d.tube} material={strand} raycast={() => null} />
      ))}
      <instancedMesh ref={beadRef} args={[undefined, undefined, allBeads.length]} raycast={() => null}>
        <sphereGeometry args={[0.02, 10, 8]} />
        <meshStandardMaterial ref={bead} roughness={0.5} emissiveIntensity={0.6} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

/** Storage granules (glycogen / PHB): a few soft, matte bodies near the poles. */
export function Granules() {
  const items = useMemo(() => {
    const rand = mulberry(77)
    const out: { p: THREE.Vector3; r: number }[] = []
    while (out.length < 6) {
      const side = out.length % 2 ? 1 : -1
      const p = new THREE.Vector3(side * (HALF * 0.55 + rand() * 0.9), (rand() * 2 - 1) * 0.5, (rand() * 2 - 1) * 0.5)
      if (insideBody(p, 0.68)) out.push({ p, r: 0.06 + rand() * 0.06 })
    }
    return out
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.65 }), [])
  useFrame(() => {
    mat.color.copy(look.granule)
    mat.emissive.copy(look.granule).multiplyScalar(0.25)
  })
  return (
    <>
      {items.map((g, i) => (
        <mesh key={i} position={g.p} scale={[1, 0.85, 0.9]} material={mat} raycast={() => null}>
          <primitive object={lumpy(g.r, i * 1.7 + 0.4, 0.12)} attach="geometry" />
        </mesh>
      ))}
    </>
  )
}

/** Plasmids as supercoiled DNA rings, not plain tori. */
function supercoil(radius: number, coil: number, turns: number) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i < 360; i++) {
    const t = (i / 360) * Math.PI * 2
    const rr = radius + coil * Math.cos(turns * t)
    pts.push(new THREE.Vector3(rr * Math.cos(t), rr * Math.sin(t), coil * Math.sin(turns * t)))
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 420, 0.01, 6, true)
}
export function Plasmids() {
  const a = useRef<THREE.Mesh>(null!)
  const b = useRef<THREE.Mesh>(null!)
  const geoA = useMemo(() => supercoil(0.15, 0.03, 11), [])
  const geoB = useMemo(() => supercoil(0.11, 0.025, 9), [])
  useFrame((_, dt) => {
    for (const m of [a.current, b.current]) {
      const mat = m.material as THREE.MeshStandardMaterial
      mat.color.copy(look.plasmid)
      mat.emissive.copy(look.plasmid)
    }
    a.current.rotation.x += dt * 0.4
    a.current.rotation.y += dt * 0.25
    b.current.rotation.y -= dt * 0.35
    b.current.rotation.z += dt * 0.2
  })
  return (
    <>
      <mesh ref={a} geometry={geoA} position={[0.9, 0.25, 0.1]} raycast={() => null}>
        <meshStandardMaterial emissiveIntensity={1.2} roughness={0.4} toneMapped={false} />
      </mesh>
      <mesh ref={b} geometry={geoB} position={[-0.8, -0.28, -0.05]} raycast={() => null}>
        <meshStandardMaterial emissiveIntensity={1.2} roughness={0.4} toneMapped={false} />
      </mesh>
    </>
  )
}

/** Crowded cytoplasm: a fine grain of proteins and metabolites. */
export function Cytoplasm({ count = 1500 }) {
  const geo = useMemo(() => {
    const rand = mulberry(97)
    const pos: number[] = []
    while (pos.length < count * 3) {
      const p = new THREE.Vector3((rand() * 2 - 1) * (HALF + 0.95), (rand() * 2 - 1) * 0.95, (rand() * 2 - 1) * 0.95)
      if (insideBody(p, 0.88)) pos.push(p.x, p.y, p.z)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    return g
  }, [count])
  const mat = useRef<THREE.PointsMaterial>(null!)
  useFrame(() => mat.current.color.copy(look.speck))
  return (
    <points geometry={geo} raycast={() => null}>
      <pointsMaterial ref={mat} size={0.016} sizeAttenuation />
    </points>
  )
}

/** The rotary motor at the base of a flagellum: rings through the envelope. */
export function Motor() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }), [])
  useFrame(() => {
    mat.color.copy(look.motor)
    mat.emissive.copy(look.motor).multiplyScalar(look.membraneGlowStrength * 2)
  })
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh position={[0, 0.02, 0]} material={mat} raycast={() => null}>
        <cylinderGeometry args={[0.022, 0.022, 0.16, 12]} />
      </mesh>
      {[-0.03, 0.02, 0.07].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat} raycast={() => null}>
          <torusGeometry args={[0.055 - i * 0.008, 0.011, 8, 28]} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ detail */

/** A lumpy, faceted blob: the way molecular illustrators draw a folded
 *  protein. Displacement depends only on position, so the duplicated vertices
 *  of the icosahedron move together and the surface never cracks. */
export function lumpy(radius: number, seed: number, amount = 0.28) {
  // merged first so neighbouring faces share vertices and shade smoothly
  const g = mergeVertices(new THREE.IcosahedronGeometry(radius, 2))
  const p = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = v.clone().normalize()
    const k = 7 / radius / 40
    const bump =
      Math.sin(v.x * k * 9 + seed) * Math.cos(v.y * k * 7 - seed * 1.3) +
      0.6 * Math.sin(v.z * k * 13 + seed * 2.1) * Math.sin(v.x * k * 5)
    v.addScaledVector(n, bump * amount * radius * 0.5)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/** Peptidoglycan: the cell wall, a net of glycan strands running around the
 *  cell, cross-linked by short peptides, between the two membranes. Drawn
 *  opaque with a discard so it shows through the outer membrane. */
export function CellWall({ geometry }: { geometry: THREE.BufferGeometry }) {
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color() } }), [])
  useFrame(() => uniforms.uColor.value.copy(look.wall))
  return (
    <mesh geometry={geometry} scale={0.96} raycast={() => null}>
      <shaderMaterial
        side={THREE.DoubleSide}
        uniforms={uniforms}
        vertexShader={`varying vec3 vP; varying vec3 vN; varying vec3 vV;
          void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`}
        fragmentShader={`uniform vec3 uColor; varying vec3 vP; varying vec3 vN; varying vec3 vV;
          void main(){
            float a = atan(vP.z, vP.y) / 6.28318;
            float strands = step(fract(a * 96.0 + vP.x * 0.35), 0.045);
            float cross = step(fract(vP.x * 22.0 + floor(a * 96.0) * 0.37), 0.05) * step(0.5, fract(a * 48.0 + 0.25));
            float m = max(strands, cross);
            // only where the wall turns away from the viewer: a lattice glimpsed
            // at the rim, not a cage over the whole cell
            float facing = abs(dot(normalize(vN), normalize(vV)));
            if (m < 0.5 || facing > 0.55) discard;
            gl_FragColor = vec4(uColor * (0.3 + 0.5 * (1.0 - facing)), 1.0);
          }`}
      />
    </mesh>
  )
}

/** Outer-membrane proteins (porins and lipoproteins) studding the surface. */
export function Porins({ count = 650, place }: { count?: number; place: (u: number, v: number) => { pos: THREE.Vector3; nrm: THREE.Vector3 } }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.55 }), [])
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.016, 0.02, 0.035, 6)
    g.translate(0, 0.006, 0)
    return g
  }, [])
  useMemo(() => {
    requestAnimationFrame(() => {
      if (!ref.current) return
      const rand = mulberry(131)
      const up = new THREE.Vector3(0, 1, 0)
      const m = new THREE.Matrix4()
      for (let i = 0; i < count; i++) {
        const { pos, nrm } = place(rand(), rand())
        const s = 0.7 + rand() * 0.7
        m.compose(pos, new THREE.Quaternion().setFromUnitVectors(up, nrm), new THREE.Vector3(s, s, s))
        ref.current.setMatrixAt(i, m)
      }
      ref.current.instanceMatrix.needsUpdate = true
    })
  }, [count, place])
  useFrame(() => mat.color.copy(look.porin))
  return <instancedMesh ref={ref} args={[geo, mat, count]} raycast={() => null} />
}

/** Chemoreceptor arrays: tightly packed lattices at both poles, the cell's nose. */
export function ReceptorArrays() {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = []
    for (const side of [-1, 1]) {
      for (let ring = 0; ring < 9; ring++) {
        const phi = (ring / 9) * 0.62
        const n = Math.max(1, Math.round(6 * ring))
        for (let k = 0; k < n; k++) {
          const th = (k / n) * Math.PI * 2 + ring * 0.3
          const r = 0.9
          out.push(new THREE.Vector3(side * (HALF + r * Math.cos(phi)), r * Math.sin(phi) * Math.cos(th), r * Math.sin(phi) * Math.sin(th)))
        }
      }
    }
    return out
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.5 }), [])
  useMemo(() => {
    requestAnimationFrame(() => {
      if (!ref.current) return
      const m = new THREE.Matrix4()
      pts.forEach((p, i) => ref.current.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
      ref.current.instanceMatrix.needsUpdate = true
    })
  }, [pts])
  useFrame(() => {
    mat.color.copy(look.receptor)
    mat.emissive.copy(look.receptor).multiplyScalar(look.membraneGlowStrength * 3)
  })
  return (
    <instancedMesh ref={ref} args={[undefined, mat, pts.length]} raycast={() => null}>
      <sphereGeometry args={[0.014, 8, 6]} />
    </instancedMesh>
  )
}

/** The Z-ring: FtsZ filaments gathering at mid-cell where it will divide. */
export function ZRing() {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const count = 120
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.45, emissiveIntensity: 0.6, toneMapped: false }), [])
  useMemo(() => {
    requestAnimationFrame(() => {
      if (!ref.current) return
      const rand = mulberry(171)
      const m = new THREE.Matrix4()
      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2
        const r = 0.86 + (rand() - 0.5) * 0.03
        m.makeTranslation((rand() - 0.5) * 0.05, r * Math.cos(th), r * Math.sin(th))
        ref.current.setMatrixAt(i, m)
      }
      ref.current.instanceMatrix.needsUpdate = true
    })
  }, [])
  useFrame(() => {
    mat.color.copy(look.zring)
    mat.emissive.copy(look.zring)
  })
  return (
    <instancedMesh ref={ref} args={[undefined, mat, count]} raycast={() => null}>
      <sphereGeometry args={[0.016, 8, 6]} />
    </instancedMesh>
  )
}

/** Macromolecular crowding: the cytoplasm packed with folded proteins of
 *  three sizes, jostling slightly, as in a molecular landscape painting. */
export function Proteins({ scale = 1 }: { scale?: number }) {
  const sets = useMemo(
    () =>
      [
        { r: 0.03, n: Math.round(150 * scale), seed: 1, key: 'prot1' as const },
        { r: 0.022, n: Math.round(130 * scale), seed: 2, key: 'prot2' as const },
        { r: 0.017, n: Math.round(120 * scale), seed: 3, key: 'prot3' as const },
      ].map((s) => {
        const rand = mulberry(200 + s.seed)
        const pts: { p: THREE.Vector3; ph: number; q: THREE.Quaternion }[] = []
        while (pts.length < s.n) {
          const p = new THREE.Vector3((rand() * 2 - 1) * (HALF + 0.8), (rand() * 2 - 1) * 0.8, (rand() * 2 - 1) * 0.8)
          if (!insideBody(p, 0.8)) continue
          const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6, rand() * 6, rand() * 6))
          pts.push({ p, ph: rand() * 6.28, q })
        }
        return { ...s, pts, geo: lumpy(s.r, s.seed * 3.1), mat: new THREE.MeshStandardMaterial({ roughness: 0.75 }) }
      }),
    [scale],
  )
  const refs = useRef<THREE.InstancedMesh[]>([])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  const cam = useMemo(() => new THREE.Vector3(), [])
  const camera = useThree((st) => st.camera)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // when the camera rides inside the cell, proteins in its path shrink away
    // so the view stays readable instead of filling with blobs
    cam.copy(camera.position)
    handles.root?.worldToLocal(cam)
    sets.forEach((s, si) => {
      s.mat.color.copy(look[s.key])
      const mesh = refs.current[si]
      if (!mesh) return
      s.pts.forEach((d, i) => {
        v.set(d.p.x + Math.sin(t * 0.8 + d.ph) * 0.02, d.p.y + Math.cos(t * 0.7 + d.ph) * 0.02, d.p.z + Math.sin(t * 0.9 + d.ph * 1.7) * 0.02)
        const k = THREE.MathUtils.smoothstep(v.distanceTo(cam), 0.3, 0.75)
        sc.setScalar(k)
        m.compose(v, d.q, sc)
        mesh.setMatrixAt(i, m)
      })
      mesh.instanceMatrix.needsUpdate = true
    })
  })
  return (
    <>
      {sets.map((s, si) => (
        <instancedMesh key={si} ref={(o) => void (o && (refs.current[si] = o))} args={[s.geo, s.mat, s.n]} raycast={() => null} />
      ))}
    </>
  )
}
