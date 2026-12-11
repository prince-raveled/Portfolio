import * as THREE from 'three'

/*
 * Shared, mutable state read every frame by the scene and the overlay. Kept
 * outside React on purpose: scroll and pointer change 60+ times a second, and
 * routing that through state would re-render the whole tree each frame.
 */
type Mode = 'bright' | 'gram' | 'fluo'
function savedMode(): Mode {
  try {
    const m = localStorage.getItem('specimen-mode')
    if (m === 'bright' || m === 'gram' || m === 'fluo') return m
  } catch {
    /* storage can be unavailable */
  }
  return 'bright'
}

export const rig = {
  /** Microscope mode (see scene/look.ts); the page reads it from <html data-mode>. */
  mode: savedMode() as Mode,
  /** Continuous shot index from the scroll: -1 hero, 0..n-1 the anchors. */
  sTarget: -1,
  /** The eased index the camera actually uses. */
  s: -1,
  /** Number of scroll anchors on the page ([data-shot]). */
  shotCount: 0,
  /** Scroll velocity in px/s, from Lenis. */
  velocity: 0,
  /** Pointer in normalised device coordinates, from window events. */
  pointer: new THREE.Vector2(0, 0),
  /** True once the pointer has moved (touch devices may never set it). */
  pointerSeen: false,
  /** Set on pointerdown over the bacterium; the scene consumes and clears it. */
  poke: false,
  /** Index of the sticker under the pointer, or -1. */
  hoveredSticker: -1,
  /** Whether the pointer is over a text panel, button or link (not the scene). */
  overUI: false,
  /** 0..1: on a phone, how far the cell is turned upright (first and last screens). */
  upright: 0,
  /** Whether the camera is currently inside the cell. */
  inside: false,
  /** Whether the pointer is over the bacterium's body. */
  overBody: false,
  /** Microscope readout, written by the camera rig, read by the HUD. */
  magnification: 4000,
  scaleBarPx: 80,
  /** Set when the scene has rendered enough frames to show. */
  ready: false,
  /** Reduced-motion preference. */
  reduced: typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  /** Coarse pointer or narrow screen. */
  mobile:
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches === true || window.innerWidth <= 720),
  /** Smooth-scroll to a page element; set once Lenis starts. */
  scrollTo: (_target: HTMLElement | number) => {},
  /** Scroll to a page position, at once or smoothly (the custom scrollbar). */
  scrollToY: (y: number, _immediate?: boolean) => window.scrollTo(0, y),
  /** The hero's signature; on desktop the scene pins it under the cell each frame. */
  signature: null as HTMLElement | null,
}

/** Switch microscope mode: scene palettes ease over, page colours follow. */
export function setMode(mode: Mode) {
  rig.mode = mode
  document.documentElement.dataset.mode = mode
  try {
    localStorage.setItem('specimen-mode', mode)
  } catch {
    /* fine: the choice just won't be remembered */
  }
}

if (typeof document !== 'undefined') document.documentElement.dataset.mode = rig.mode

/** Scene handles the camera rig needs from the bacterium, filled on mount. */
export const handles = {
  root: null as THREE.Object3D | null,
  /** The cell body mesh itself (inside the squash-and-stretch group). */
  body: null as THREE.Mesh | null,
  /** One per timeline sticker: the sticker centre and a point out along its normal. */
  stickers: [] as { anchor: THREE.Object3D; mount: THREE.Object3D }[],
  /** The chromosome's centre line, in the bacterium's local space. */
  spine: null as THREE.CatmullRomCurve3 | null,
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as { __rig: unknown }).__rig = { rig, handles }
}
