import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Sparkles, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { Bacterium } from './Bacterium'
import { Drifters } from './Drifters'
import { CameraRig } from './CameraRig'
import { SignatureAnchor } from './SignatureAnchor'
import { Post } from './Post'
import { look, stepLook } from './look'
import { rig } from '../rig'
import { TIMELINE, PROJECTS } from '../data/content'

const T = TIMELINE.length
const P = PROJECTS.length

/** The sky behind the specimen: three variants per microscope mode (outside,
 *  inside the cell, dusk at the end), blended by where the reader is. */
function Sky() {
  const uniforms = useMemo(
    () => ({ uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() } }),
    [],
  )
  useFrame(() => {
    const s = rig.s
    const cell = THREE.MathUtils.smoothstep(s, T - 0.6, T + 0.2) * (1 - THREE.MathUtils.smoothstep(s, T + P - 0.8, T + P))
    const dusk = THREE.MathUtils.smoothstep(s, T + P - 0.5, T + P + 1.2)
    ;(['uTop', 'uMid', 'uBottom'] as const).forEach((k, i) => {
      uniforms[k].value.copy(look.sky.day[i]).lerp(look.sky.cell[i], cell).lerp(look.sky.dusk[i], dusk)
    })
  })
  return (
    <mesh scale={28} raycast={() => null}>
      <sphereGeometry args={[1, 48, 48]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
        fragmentShader={`
          uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBottom; varying vec3 vDir;
          void main(){
            float t = vDir.y * 1.6;
            vec3 c = t > 0.0 ? mix(uMid, uTop, smoothstep(0.0, 1.0, t)) : mix(uMid, uBottom, smoothstep(0.0, 1.0, -t));
            gl_FragColor = vec4(c, 1.0);
          }`}
      />
    </mesh>
  )
}

/** Advances the mode palette before anything reads it, and drives the lights. */
function Lighting() {
  const scene = useThree((s) => s.scene)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const key = useRef<THREE.DirectionalLight>(null!)
  const fill = useRef<THREE.DirectionalLight>(null!)
  useFrame((_, dt) => {
    stepLook(Math.min(dt, 1 / 20))
    hemi.current.intensity = look.hemi
    key.current.intensity = look.key
    fill.current.intensity = look.fill
    scene.environmentIntensity = look.env
  }, -1)
  return (
    <>
      <hemisphereLight ref={hemi} args={['#fff6e6', '#4d6a5a', 0.3]} />
      <directionalLight ref={key} position={[3, 6, 6]} intensity={2.6} color="#ffe1c4" />
      <directionalLight ref={fill} position={[-6, 2, -4]} intensity={0.9} color="#b9dcff" />
    </>
  )
}

export function Stage() {
  const setDpr = useThree((s) => s.setDpr)
  // Every resolution change reallocates all the render targets and stalls a
  // frame or more, so it may sharpen once and back off once, never flip-flop.
  const res = useRef<'start' | 'up' | 'down'>('start')
  return (
    <>
      {/* sharpen when the machine keeps up, back off when it doesn't */}
      <PerformanceMonitor
        bounds={() => [50, 58]}
        onIncline={() => {
          if (res.current !== 'start') return
          res.current = 'up'
          setDpr(Math.min(window.devicePixelRatio, rig.mobile ? 1.5 : 2))
        }}
        onDecline={() => {
          if (res.current === 'down') return
          res.current = 'down'
          setDpr(1)
        }}
        flipflops={Infinity}
      />
      <Sky />
      <Lighting />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={5} color="#fff1dc" position={[2, 4, 6]} scale={[5, 2, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#fff8ee" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[12, 6, 1]} />
        <Lightformer form="rect" intensity={2} color="#cfe9ff" position={[-6, 1, -2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="ring" intensity={2.5} color="#ffd7b0" position={[5, 1, 2]} rotation-y={-Math.PI / 2} scale={3} />
        <mesh scale={30}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshBasicMaterial color="#e8e6cf" side={THREE.BackSide} />
        </mesh>
      </Environment>

      <Bacterium />
      <Drifters />
      <Sparkles count={rig.mobile ? 50 : 110} scale={[16, 8, 12]} size={2.6} speed={0.25} opacity={0.55} color="#fff7e0" />

      <CameraRig />
      <SignatureAnchor />
      <Post />
    </>
  )
}
