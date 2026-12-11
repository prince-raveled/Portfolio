import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, DepthOfField, Vignette, SMAA, BrightnessContrast } from '@react-three/postprocessing'
import * as THREE from 'three'
import type { DepthOfFieldEffect, BloomEffect, BrightnessContrastEffect } from 'postprocessing'
import { look } from './look'
import { focus, dof } from './CameraRig'
import { rig } from '../rig'

/*
 * Depth of field that follows the camera rig's focus point every frame (an
 * auto-focus), then bloom for the glowing chromosome and plasmids, a soft
 * vignette and SMAA. Grain lives in the HTML overlay, so it never blurs.
 *
 * Every pass here spreads pixels into their neighbours, so one NaN in the
 * scene turns the whole frame black. Keep scene materials NaN-free: see the
 * normal repair in Bacterium's body geometry.
 */
export function Post() {
  const dofRef = useRef<DepthOfFieldEffect>(null)
  const bloomRef = useRef<BloomEffect>(null)
  const toneRef = useRef<BrightnessContrastEffect>(null)
  useFrame((_, dt) => {
    // inside the cell brightfield washes out (pale cytoplasm, lit from all
    // sides), so it is pulled down there; the other modes keep their levels
    const tone = toneRef.current
    if (tone) {
      const dim = rig.inside ? 1 - look.insideExposure : 0
      tone.brightness = THREE.MathUtils.damp(tone.brightness, -dim * 0.45, 3, Math.min(dt, 0.05))
      tone.contrast = THREE.MathUtils.damp(tone.contrast, dim * 0.35, 3, Math.min(dt, 0.05))
    }
    if (bloomRef.current) bloomRef.current.intensity = look.bloom
    const e = dofRef.current
    if (!e || !Number.isFinite(dof.bokeh + dof.range + focus.x + focus.y + focus.z)) return
    if (e.target) e.target.copy(focus)
    e.bokehScale = rig.mobile ? dof.bokeh * 0.6 : dof.bokeh
    e.cocMaterial.focusRange = Math.max(0.05, dof.range)
  })
  return (
    <EffectComposer
      multisampling={0}
      stencilBuffer={false}
      ref={(c) => {
        if (import.meta.env.DEV && c) (window as unknown as { __composer: unknown }).__composer = c
      }}
    >
      <DepthOfField ref={dofRef} target={[0.3, 0, 0]} focusRange={3} bokehScale={3} height={rig.mobile ? 360 : 432} />
      <Bloom ref={bloomRef} intensity={0.45} luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur />
      <BrightnessContrast ref={toneRef} brightness={0} contrast={0} />
      <Vignette offset={0.28} darkness={0.5} />
      <SMAA />
    </EffectComposer>
  )
}
