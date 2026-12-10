import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { look } from './look'

/*
 * Other microbes far behind and in front of the hero, left soft by the depth of
 * field: a few rods, cocci in a short chain and a spirillum. They give the
 * scene depth without competing with the main bacterium.
 */
type Kind = 'rod' | 'coccus' | 'spiral'
const DRIFTERS: { kind: Kind; pos: [number, number, number]; scale: number; color: string; speed: number }[] = [
  { kind: 'rod', pos: [-7, 2.6, -9], scale: 0.9, color: '#bfe3c9', speed: 0.12 },
  { kind: 'coccus', pos: [6.5, -2.4, -7], scale: 0.7, color: '#f2c9c2', speed: 0.18 },
  { kind: 'spiral', pos: [-5.5, -3, -6], scale: 0.8, color: '#c9d9f2', speed: 0.1 },
  { kind: 'rod', pos: [8, 3.2, -12], scale: 1.2, color: '#d9e7c0', speed: 0.08 },
  { kind: 'coccus', pos: [-3.2, 3.6, 2.5], scale: 0.35, color: '#f6dcc0', speed: 0.22 },
  { kind: 'rod', pos: [3.6, -2.9, 3], scale: 0.3, color: '#cfe9d9', speed: 0.2 },
]

function Shape({ kind, color, index }: { kind: Kind; color: string; index: number }) {
  const material = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.15, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') }),
    [color],
  )
  useFrame(() => {
    material.color.copy(look.drifters[index % look.drifters.length])
  })
  const spiral = useMemo(() => {
    const pts = Array.from({ length: 120 }, (_, i) => {
      const t = i / 119
      return new THREE.Vector3((t - 0.5) * 4, Math.sin(t * Math.PI * 6) * 0.35, Math.cos(t * Math.PI * 6) * 0.35)
    })
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.14, 12, false)
  }, [])
  if (kind === 'rod')
    return (
      <mesh rotation={[0, 0, Math.PI / 2]} raycast={() => null}>
        <capsuleGeometry args={[0.6, 1.6, 16, 32]} />
        <primitive object={material} attach="material" />
      </mesh>
    )
  if (kind === 'coccus')
    return (
      <group>
        {[-1.1, 0, 1.1].map((x, i) => (
          <mesh key={i} position={[x, Math.sin(i) * 0.1, 0]}>
            <sphereGeometry args={[0.58, 32, 32]} />
            <primitive object={material} attach="material" />
          </mesh>
        ))}
      </group>
    )
  return <mesh geometry={spiral} material={material} />
}

export function Drifters() {
  const refs = useRef<THREE.Group[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    refs.current.forEach((g, i) => {
      if (!g) return
      const d = DRIFTERS[i]
      g.position.y = d.pos[1] + Math.sin(t * d.speed * 3 + i) * 0.3
      g.rotation.z = t * d.speed * 0.6 + i
      g.rotation.y = t * d.speed * 0.4
    })
  })
  return (
    <>
      {DRIFTERS.map((d, i) => (
        <group key={i} ref={(g) => void (g && (refs.current[i] = g))} position={d.pos} scale={d.scale}>
          <Shape kind={d.kind} color={d.color} index={i} />
        </group>
      ))}
    </>
  )
}
