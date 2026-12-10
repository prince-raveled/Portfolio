import * as THREE from 'three'
import { rig } from '../rig'

/*
 * Microscope modes. Instead of a light/dark switch, the reader changes how the
 * specimen is imaged, the way a lab would:
 *
 *   bright  Brightfield: unstained, a living cell in warm light.
 *   gram    Gram stain: crystal violet on the cell, safranin pink on the
 *           neighbours, on a stained glass slide.
 *   fluo    Fluorescence: a dark field, the membrane glowing GFP green, the
 *           chromosome DAPI blue, the plasmids mCherry red.
 *
 * `look` holds the values actually on screen; every frame they ease toward the
 * chosen palette, so switching modes is a smooth wash rather than a cut.
 */
export type Mode = 'bright' | 'gram' | 'fluo'
export const MODES: { id: Mode; name: string; swatch: string }[] = [
  { id: 'bright', name: 'Brightfield', swatch: '#9fd3b1' },
  { id: 'gram', name: 'Gram stain', swatch: '#8a4fd1' },
  { id: 'fluo', name: 'Fluorescence', swatch: '#3dff8e' },
]

type Palette = {
  sky: { day: string[]; cell: string[]; dusk: string[] }
  membrane: string
  innerWall: string
  atten: string
  sheen: string
  transmission: number
  rim: string
  rimStrength: number
  membraneGlow: string
  membraneGlowStrength: number
  dna: string
  innerMembrane: string
  granule: string
  mrna: string
  speck: string
  motor: string
  prot1: string
  prot2: string
  prot3: string
  wall: string
  porin: string
  receptor: string
  zring: string
  dnaBead: string
  dnaGlow: string
  dnaGlowStrength: number
  ribo: string
  plasmid: string
  pili: string
  flagella: string
  cheeks: string
  drifters: string[]
  hemi: number
  /** Exposure while the camera rides inside the cell. */
  insideExposure: number
  key: number
  fill: number
  env: number
  bloom: number
  dust: string
}

export const PALETTES: Record<Mode, Palette> = {
  bright: {
    sky: {
      day: ['#7fa892', '#d9d6b8', '#e7c9a9'],
      cell: ['#4f8f70', '#cfe6c4', '#9ccaa6'],
      dusk: ['#7f93b8', '#f0d2b0', '#eaa98f'],
    },
    membrane: '#c6efd7',
    innerWall: '#9fd9b3',
    atten: '#6fbf93',
    sheen: '#e9fff1',
    transmission: 0.95,
    rim: '#eafff2',
    rimStrength: 0.4,
    membraneGlow: '#000000',
    membraneGlowStrength: 0,
    dna: '#ffb38a',
    innerMembrane: '#e8fff1',
    granule: '#f3e2b8',
    mrna: '#ffd6e4',
    speck: '#5f9f7b',
    motor: '#5e8f74',
    prot1: '#d6c07e',
    prot2: '#9cc7c4',
    prot3: '#d8a59a',
    wall: '#d6f0c0',
    porin: '#b9e6cb',
    receptor: '#5e9e7c',
    zring: '#ffcf6b',
    dnaBead: '#ffe3bf',
    dnaGlow: '#ff7a4d',
    dnaGlowStrength: 1.15,
    ribo: '#fff2cf',
    plasmid: '#5fd3ff',
    pili: '#9fd8b5',
    flagella: '#7fc79c',
    cheeks: '#ff8fa6',
    drifters: ['#bfe3c9', '#f2c9c2', '#c9d9f2', '#d9e7c0', '#f6dcc0', '#cfe9d9'],
    hemi: 0.3,
    insideExposure: 0.66,
    key: 2.6,
    fill: 0.9,
    env: 1,
    bloom: 0.45,
    dust: '#fff7e0',
  },
  gram: {
    sky: {
      day: ['#b9a2d6', '#f4ecf3', '#efd3df'],
      cell: ['#7d58b3', '#e6d8f0', '#c9a9e0'],
      dusk: ['#8d7fb8', '#f6dde6', '#e7a9c3'],
    },
    membrane: '#cfb2f2',
    innerWall: '#c7a6ec',
    atten: '#6a32b8',
    sheen: '#f4eaff',
    transmission: 0.9,
    rim: '#f5ecff',
    rimStrength: 0.45,
    membraneGlow: '#000000',
    membraneGlowStrength: 0,
    dna: '#ff8fbf',
    innerMembrane: '#f3e8ff',
    granule: '#f7dff0',
    mrna: '#ffe3f0',
    speck: '#8a5cc0',
    motor: '#7b55ad',
    prot1: '#dca9cc',
    prot2: '#b9a6e0',
    prot3: '#e8bfd2',
    wall: '#e6d2ff',
    porin: '#d6bff5',
    receptor: '#8a5cc0',
    zring: '#ff7fb0',
    dnaBead: '#ffd3e8',
    dnaGlow: '#e0367a',
    dnaGlowStrength: 1.1,
    ribo: '#fbe6ff',
    plasmid: '#ffd23f',
    pili: '#b48ad8',
    flagella: '#9b6fd0',
    cheeks: '#ff7fb0',
    drifters: ['#f2a7c3', '#e88fb2', '#f5b8cf', '#ec9dbb', '#f7c3d6', '#e994b6'],
    hemi: 0.32,
    insideExposure: 0.95,
    key: 2.4,
    fill: 1,
    env: 1,
    bloom: 0.4,
    dust: '#fff0fb',
  },
  fluo: {
    sky: {
      day: ['#03060d', '#070c16', '#04070e'],
      cell: ['#021009', '#06180f', '#03100a'],
      dusk: ['#060414', '#0c0a1c', '#08051a'],
    },
    membrane: '#0f3a24',
    innerWall: '#0c3a22',
    atten: '#0b2a1a',
    sheen: '#3dff8e',
    transmission: 0.82,
    rim: '#3dff8e',
    rimStrength: 1.6,
    membraneGlow: '#1fbf63',
    membraneGlowStrength: 0.25,
    dna: '#6f97ff',
    innerMembrane: '#3dff8e',
    granule: '#2a4a3a',
    mrna: '#ffb36b',
    speck: '#1d6b43',
    motor: '#2fd877',
    prot1: '#1e3d6b',
    prot2: '#173a2a',
    prot3: '#3a1d3a',
    wall: '#1fbf63',
    porin: '#2fd877',
    receptor: '#ffb36b',
    zring: '#ff6fa8',
    dnaBead: '#b8c8ff',
    dnaGlow: '#4a74ff',
    dnaGlowStrength: 1.8,
    ribo: '#7ff0ff',
    plasmid: '#ff3f8e',
    pili: '#3dff8e',
    flagella: '#2fd877',
    cheeks: '#ff5fa0',
    drifters: ['#0f5c33', '#5c0f3a', '#0f2f5c', '#145c2b', '#5c360f', '#0f5c4a'],
    hemi: 0.08,
    insideExposure: 1,
    key: 0.5,
    fill: 0.35,
    env: 0.25,
    bloom: 0.85,
    dust: '#8dffbf',
  },
}

const c = () => new THREE.Color()
export const look = {
  sky: { day: [c(), c(), c()], cell: [c(), c(), c()], dusk: [c(), c(), c()] },
  membrane: c(),
  innerWall: c(),
  atten: c(),
  sheen: c(),
  transmission: 0.95,
  rim: c(),
  rimStrength: 0.4,
  membraneGlow: c(),
  membraneGlowStrength: 0,
  dna: c(),
  innerMembrane: c(),
  granule: c(),
  mrna: c(),
  speck: c(),
  motor: c(),
  prot1: c(),
  prot2: c(),
  prot3: c(),
  wall: c(),
  porin: c(),
  receptor: c(),
  zring: c(),
  dnaBead: c(),
  dnaGlow: c(),
  dnaGlowStrength: 1.15,
  ribo: c(),
  plasmid: c(),
  pili: c(),
  flagella: c(),
  cheeks: c(),
  drifters: [c(), c(), c(), c(), c(), c()],
  hemi: 0.3,
  insideExposure: 0.66,
  key: 2.6,
  fill: 0.9,
  env: 1,
  bloom: 0.45,
  dust: c(),
}

const tmp = new THREE.Color()
function snapOrEase(target: Palette, k: number) {
  const col = (dst: THREE.Color, hex: string) => dst.lerp(tmp.set(hex), k)
  ;(['day', 'cell', 'dusk'] as const).forEach((s) => look.sky[s].forEach((dst, i) => col(dst, target.sky[s][i])))
  col(look.membrane, target.membrane)
  col(look.innerWall, target.innerWall)
  col(look.atten, target.atten)
  col(look.sheen, target.sheen)
  col(look.rim, target.rim)
  col(look.membraneGlow, target.membraneGlow)
  col(look.dna, target.dna)
  col(look.innerMembrane, target.innerMembrane)
  col(look.granule, target.granule)
  col(look.mrna, target.mrna)
  col(look.speck, target.speck)
  col(look.motor, target.motor)
  col(look.prot1, target.prot1)
  col(look.prot2, target.prot2)
  col(look.prot3, target.prot3)
  col(look.wall, target.wall)
  col(look.porin, target.porin)
  col(look.receptor, target.receptor)
  col(look.zring, target.zring)
  col(look.dnaBead, target.dnaBead)
  col(look.dnaGlow, target.dnaGlow)
  col(look.ribo, target.ribo)
  col(look.plasmid, target.plasmid)
  col(look.pili, target.pili)
  col(look.flagella, target.flagella)
  col(look.cheeks, target.cheeks)
  col(look.dust, target.dust)
  look.drifters.forEach((dst, i) => col(dst, target.drifters[i % target.drifters.length]))
  const num = (a: number, b: number) => a + (b - a) * k
  look.transmission = num(look.transmission, target.transmission)
  look.rimStrength = num(look.rimStrength, target.rimStrength)
  look.membraneGlowStrength = num(look.membraneGlowStrength, target.membraneGlowStrength)
  look.dnaGlowStrength = num(look.dnaGlowStrength, target.dnaGlowStrength)
  look.hemi = num(look.hemi, target.hemi)
  look.insideExposure = num(look.insideExposure, target.insideExposure)
  look.key = num(look.key, target.key)
  look.fill = num(look.fill, target.fill)
  look.env = num(look.env, target.env)
  look.bloom = num(look.bloom, target.bloom)
}

// start on the saved mode, already settled
snapOrEase(PALETTES[rig.mode], 1)

/** Ease `look` toward the current mode's palette. Called once per frame. */
export function stepLook(dt: number) {
  snapOrEase(PALETTES[rig.mode], 1 - Math.pow(0.02, dt))
}
