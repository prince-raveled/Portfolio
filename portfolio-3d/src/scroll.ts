import Lenis from 'lenis'
import { rig } from './rig'

/*
 * Scroll → shot index.
 *
 * Every element marked [data-shot] is a camera stop, in document order. A
 * reference line sits partway down the viewport; as each anchor's top crosses
 * it the index advances by one. Between two anchors the progress is remapped
 * with a dwell curve, so the camera holds still near each stop and travels in
 * the middle stretch, which is what makes it read as deliberate shots rather
 * than a camera dragged by the scrollbar.
 */
// Fraction of the viewport height. On a phone the card and the subject share
// one column, so a stop begins while its card is still in the lower part of
// the screen and the camera holds while the card rises; the subject is lifted
// into the top half (see CameraRig) so the two never overlap.
const REF_LINE = rig.mobile ? 0.8 : 0.42
const DWELL = 0.3 // share of each stretch spent holding at either end

function dwell(t: number) {
  if (t <= DWELL) return 0
  if (t >= 1 - DWELL) return 1
  const u = (t - DWELL) / (1 - 2 * DWELL)
  return u * u * (3 - 2 * u)
}

function computeTarget(anchors: HTMLElement[]) {
  const n = anchors.length
  rig.shotCount = n
  if (!n) return -1
  const y = window.scrollY
  const ref = y + window.innerHeight * REF_LINE
  const tops = anchors.map((el) => el.getBoundingClientRect().top + y)
  if (ref <= tops[0]) {
    const lead = Math.max(1, tops[0] - window.innerHeight * REF_LINE)
    return -1 + dwell(Math.min(1, Math.max(0, y / lead)))
  }
  if (ref >= tops[n - 1]) return n - 1
  for (let i = 0; i < n - 1; i++) {
    if (ref <= tops[i + 1]) {
      const t = (ref - tops[i]) / Math.max(1, tops[i + 1] - tops[i])
      return i + dwell(t)
    }
  }
  return n - 1
}

export function startScroll() {
  const lenis = rig.reduced
    ? null
    : new Lenis({ lerp: 0.075, wheelMultiplier: 0.85, touchMultiplier: 1.3, smoothWheel: true })

  let anchors: HTMLElement[] = []
  const collect = () => {
    anchors = Array.from(document.querySelectorAll<HTMLElement>('[data-shot]'))
  }
  collect()
  const observer = new MutationObserver(collect)
  observer.observe(document.body, { childList: true, subtree: true })

  rig.scrollTo = (target) => {
    // land each card where its camera stop holds still (see REF_LINE)
    const offset = -window.innerHeight * (rig.mobile ? 0.62 : 0.3)
    if (lenis) lenis.scrollTo(target as HTMLElement, { offset, duration: 1.6 })
    else if (typeof target === 'number') window.scrollTo({ top: target })
    else target.scrollIntoView({ block: 'start' })
  }

  rig.scrollToY = (y, immediate = false) => {
    if (lenis) lenis.scrollTo(y, immediate ? { immediate: true } : { duration: 1.1 })
    else window.scrollTo({ top: y })
  }

  let raf = 0
  let lastY = window.scrollY
  let lastT = performance.now()
  const loop = (time: number) => {
    lenis?.raf(time)
    rig.sTarget = computeTarget(anchors)
    const dt = Math.max(1, time - lastT)
    const v = ((window.scrollY - lastY) / dt) * 1000
    rig.velocity += (v - rig.velocity) * 0.2
    lastY = window.scrollY
    lastT = time
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)

  const onMove = (e: PointerEvent) => {
    rig.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
    rig.pointerSeen = true
    const el = e.target as Element | null
    rig.overUI = !!el?.closest?.('a, button, .tl-card, .work, .panel, .contact-inner, .hero-row, .hero-stats, .section-head, .dive, .hud-nav, .hud-name, .sbar')
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  return () => {
    cancelAnimationFrame(raf)
    observer.disconnect()
    window.removeEventListener('pointermove', onMove)
    lenis?.destroy()
  }
}
