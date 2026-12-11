import { useEffect, useRef } from 'react'
import { rig } from '../rig'

/*
 * The browser's own scrollbar is hidden (see styles.css): on Windows it is a
 * grey bar with arrows that cuts a strip off the scene. This one floats over
 * the scene, takes the cell's colour in each mode, brightens while the page
 * moves, and can still be dragged or clicked like the real thing.
 */
export function ScrollBar() {
  const bar = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const track = bar.current!
    const knob = thumb.current!
    const geometry = () => {
      const view = window.innerHeight
      const page = document.documentElement.scrollHeight
      const room = track.clientHeight
      const size = Math.max(42, (room * view) / Math.max(page, 1))
      const max = Math.max(1, page - view)
      return { size, max, travel: Math.max(1, room - size) }
    }

    let frame = 0
    let idle = 0
    const draw = () => {
      frame = 0
      const { size, max, travel } = geometry()
      knob.style.height = `${size}px`
      knob.style.transform = `translateY(${((window.scrollY / max) * travel).toFixed(1)}px)`
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const onScroll = () => {
      schedule()
      track.classList.add('is-active')
      clearTimeout(idle)
      idle = window.setTimeout(() => track.classList.remove('is-active'), 1100)
    }

    // drag the thumb; click the rail to glide there
    let drag: { startY: number; startScroll: number } | null = null
    const onDown = (e: PointerEvent) => {
      e.preventDefault()
      const { size, max, travel } = geometry()
      if (e.target === knob) {
        drag = { startY: e.clientY, startScroll: window.scrollY }
        knob.setPointerCapture(e.pointerId)
        track.classList.add('is-drag')
      } else {
        const y = e.clientY - track.getBoundingClientRect().top - size / 2
        rig.scrollToY((Math.min(travel, Math.max(0, y)) / travel) * max)
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      const { max, travel } = geometry()
      const y = drag.startScroll + ((e.clientY - drag.startY) / travel) * max
      rig.scrollToY(Math.min(max, Math.max(0, y)), true)
    }
    const onUp = () => {
      drag = null
      track.classList.remove('is-drag')
    }

    draw()
    const resize = new ResizeObserver(schedule)
    resize.observe(document.body)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', schedule)
    track.addEventListener('pointerdown', onDown)
    knob.addEventListener('pointermove', onMove)
    knob.addEventListener('pointerup', onUp)
    knob.addEventListener('pointercancel', onUp)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(idle)
      resize.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', schedule)
      track.removeEventListener('pointerdown', onDown)
      knob.removeEventListener('pointermove', onMove)
      knob.removeEventListener('pointerup', onUp)
      knob.removeEventListener('pointercancel', onUp)
    }
  }, [])

  return (
    <div className="sbar" ref={bar} aria-hidden="true">
      <div className="sbar-thumb" ref={thumb} />
    </div>
  )
}
