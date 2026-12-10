import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Stage } from './scene/Stage'
import { startScroll } from './scroll'
import { rig } from './rig'
import { Loader } from './ui/Loader'
import { Hud } from './ui/Hud'
import { Grain } from './ui/Grain'
import { Hero, Journey, Inside, Recognition, Contact } from './ui/Sections'

/** Marks the scene ready after it has drawn a few frames, so the loader lifts
 *  onto a scene whose shaders have compiled rather than onto a stutter. */
function ReadyWatch() {
  const frames = useRef(0)
  useFrame(() => {
    frames.current++
    if (frames.current === 24) rig.ready = true
  })
  return null
}

export default function App() {
  // Sticker textures are drawn with the page fonts, so wait for them first.
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    Promise.all([
      document.fonts.load('700 80px "Fraunces Variable"'),
      document.fonts.load('700 36px "Manrope Variable"'),
    ])
      .catch(() => undefined)
      .then(() => setFontsReady(true))
  }, [])

  useEffect(() => startScroll(), [])

  return (
    <>
      <Loader />
      <div className="scene" aria-hidden="true">
        {fontsReady && (
          <Canvas
            dpr={rig.mobile ? [1, 1.25] : [1, 1.6]}
            camera={{ position: [0.7, 0.55, 8.6], fov: 34, near: 0.1, far: 70 }}
            gl={{ antialias: false, stencil: false, toneMapping: THREE.ACESFilmicToneMapping, powerPreference: 'high-performance' }}
            onCreated={(state) => {
              if (import.meta.env.DEV) (window as unknown as { __three: unknown }).__three = state
            }}
          >
            <Suspense fallback={null}>
              <Stage />
              <ReadyWatch />
            </Suspense>
          </Canvas>
        )}
      </div>
      <Hud />
      <Grain />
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
