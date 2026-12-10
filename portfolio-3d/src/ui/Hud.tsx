import { useEffect, useRef, useState } from 'react'
import { rig, setMode } from '../rig'
import { MODES, type Mode } from '../scene/look'
import { PROFILE, TIMELINE, PROJECTS } from '../data/content'

/*
 * What sits on top of the page: the section links, the microscope's
 * magnification readout, and the stain switch. Readout values are written
 * straight to the DOM each frame; nothing here re-renders while scrolling.
 */
const END = TIMELINE.length + PROJECTS.length + 0.2

export function Hud() {
  const mag = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const readout = useRef<HTMLDivElement>(null)
  const [mode, setModeState] = useState<Mode>(rig.mode)
  const [wash, setWash] = useState<{ key: number; color: string } | null>(null)

  useEffect(() => {
    let raf = 0
    let shown = rig.magnification
    const tick = () => {
      shown += (rig.magnification - shown) * 0.15
      const m = Math.round(shown / 50) * 50
      if (mag.current) mag.current.textContent = `× ${m.toLocaleString('en-US')}`
      if (bar.current) bar.current.style.width = `${rig.scaleBarPx.toFixed(1)}px`
      const atEnd = Math.min(1, Math.max(0, (rig.s - END) * 2))
      if (readout.current) readout.current.style.opacity = String(1 - atEnd)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (el) rig.scrollTo(el)
  }

  const choose = (m: (typeof MODES)[number]) => {
    if (m.id === mode) return
    setMode(m.id)
    setModeState(m.id)
    setWash({ key: Date.now(), color: m.swatch })
  }

  const active = MODES.find((m) => m.id === mode)!

  return (
    <div className="hud">
      <nav className="hud-nav" aria-label="Sections">
        <a href="#journey" onClick={jump('journey')}>Journey</a>
        <a href="#work" onClick={jump('work')}>Work</a>
        <a href="#contact" onClick={jump('contact')}>Contact</a>
        <a className="hud-cv" href={PROFILE.resumeResearch} target="_blank" rel="noreferrer">
          Résumé
        </a>
      </nav>

      <div className="hud-readout" ref={readout} aria-hidden="true">
        <span className="hud-mag" ref={mag}>× 4,000</span>
        <span className="hud-scale">
          <span className="hud-bar" ref={bar} />
          <span>0.5 µm</span>
        </span>
      </div>

      <div className="stains" role="radiogroup" aria-label="Microscope mode">
        <span className="stains-name" aria-hidden="true">{active.name}</span>
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={m.id === mode}
            aria-label={m.name}
            title={m.name}
            className={`stain ${m.id === mode ? 'is-on' : ''}`}
            style={{ '--swatch': m.swatch } as React.CSSProperties}
            onClick={() => choose(m)}
          />
        ))}
      </div>

      {wash && <span key={wash.key} className="wash" style={{ '--wash': wash.color } as React.CSSProperties} aria-hidden="true" />}
    </div>
  )
}
