import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Stage } from './scene/Stage'
import { transmissionScale } from './scene/Bacterium'
import { startScroll } from './scroll'
import { rig } from './rig'
import { Loader } from './ui/Loader'
import { Hud } from './ui/Hud'
import { Grain } from './ui/Grain'
import { ScrollBar } from './ui/ScrollBar'
import { Hero, Journey, Inside, Recognition, Contact } from './ui/Sections'

/**
 * Starts the render loop only after every scene shader has compiled, using the
 * browser's parallel compiler (KHR_parallel_shader_compile) where it exists.
 * Compiling on the first frames instead froze phones for seconds. Then the
 * scene is marked ready after a few smooth frames and the intro lifts.
 */
function Warmup() {
  const { gl, scene, camera, setFrameloop } = useThree()
  const frames = useRef(0)
  useEffect(() => {
    let started = false
    const start = () => {
      if (started) return
      started = true
      setFrameloop('always')
    }
    // never wait forever: start anyway after a few seconds
    const timeout = setTimeout(start, 4000)
    gl.compileAsync(scene, camera).then(start, start)
    return () => clearTimeout(timeout)
  }, [gl, scene, camera, setFrameloop])
  useFrame(() => {
    frames.current++
    if (frames.current === 6) rig.ready = true
  })
  return null
}

export default function App() {
  useEffect(() => startScroll(), [])

  return (
    <>
      <Loader />
      <div className="scene" aria-hidden="true">
        <Canvas
            frameloop="never"
            // Size the canvas by its layout box. Measured on screen, it caught the
            // intro's 1.12x focus-in scale (see .scene in styles.css) partway, so the
            // first screen came up zoomed and cropped until the first scroll re-measured it.
            resize={{ offsetSize: true, scroll: false }}
            dpr={rig.mobile ? [1, 1.25] : [1, 1.6]}
            camera={{ position: [0.7, 0.55, 8.6], fov: 34, near: 0.1, far: 70 }}
            gl={{ antialias: false, stencil: false, toneMapping: THREE.ACESFilmicToneMapping, powerPreference: 'high-performance' }}
            onCreated={(state) => {
              state.gl.transmissionResolutionScale = transmissionScale.value
              if (import.meta.env.DEV) Object.assign(window, { __three: state, __transScale: transmissionScale })
            }}
          >
            <Suspense fallback={null}>
              <Stage />
              <Warmup />
            </Suspense>
          </Canvas>
      </div>
      <Hud />
      <Grain />
      <ScrollBar />
      <main className="content">
        <Hero />
        <Journey />
        <Inside />
        <Recognition />
        <Contact />
      </main>
    </>
  )
}
