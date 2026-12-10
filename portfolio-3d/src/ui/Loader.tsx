import { useEffect, useState } from 'react'
import { rig } from '../rig'

/*
 * The intro is the microscope coming into focus: a plain cover while the scene
 * compiles its shaders, then the cover lifts onto a heavily blurred, slightly
 * over-magnified view that racks into sharp focus. No spinner, no words.
 *
 * Fires a 'scene-ready' event when the focus pull starts, which the hero uses
 * to time its own entrance.
 */
export function Loader() {
  const [phase, setPhase] = useState<'cover' | 'focus' | 'done'>('cover')

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('is-loading')
    const start = performance.now()
    let raf = 0
    const wait = () => {
      if (rig.ready || performance.now() - start > 15000) {
        setPhase('focus')
        root.classList.remove('is-loading')
        root.classList.add('is-focusing')
        window.dispatchEvent(new Event('scene-ready'))
        setTimeout(() => {
          root.classList.remove('is-focusing')
          setPhase('done')
        }, 2200)
        return
      }
      raf = requestAnimationFrame(wait)
    }
    raf = requestAnimationFrame(wait)
    return () => cancelAnimationFrame(raf)
  }, [])

  if (phase === 'done') return null
  return <div className={`cover ${phase === 'focus' ? 'is-lifting' : ''}`} aria-hidden="true" />
}

/** Resolves once the intro has started, for entrances that should wait for it. */
export function onSceneReady(fn: () => void) {
  if (!document.documentElement.classList.contains('is-loading') && rig.ready) {
    fn()
    return () => {}
  }
  window.addEventListener('scene-ready', fn, { once: true })
  return () => window.removeEventListener('scene-ready', fn)
}
