import * as THREE from 'three'
import type { Sticker } from '../data/content'

/*
 * Draws one sticker as die-cut vinyl: a white cut border, a coloured face, a
 * small glyph and one or two lines of type, onto a canvas used as a texture.
 * It repaints itself once the page fonts have loaded.
 */
const SIZE = 512
const SCALE = 2 // drawn at 1024px so close-ups stay crisp

function shapePath(ctx: CanvasRenderingContext2D, shape: Sticker['shape'], inset: number) {
  const c = SIZE / 2
  const r = c - inset
  ctx.beginPath()
  if (shape === 'pill') {
    const h = r * 0.62
    const rr = h
    ctx.moveTo(c - r + rr, c - h)
    ctx.lineTo(c + r - rr, c - h)
    ctx.arc(c + r - rr, c, rr, -Math.PI / 2, Math.PI / 2)
    ctx.lineTo(c - r + rr, c + h)
    ctx.arc(c - r + rr, c, rr, Math.PI / 2, (3 * Math.PI) / 2)
  } else if (shape === 'badge') {
    // a scalloped seal
    const teeth = 18
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / 2
      const rad = i % 2 === 0 ? r : r * 0.9
      const x = c + Math.cos(a) * rad
      const y = c + Math.sin(a) * rad
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
  } else {
    ctx.arc(c, c, r, 0, Math.PI * 2)
  }
  ctx.closePath()
}

function glyph(ctx: CanvasRenderingContext2D, kind: Sticker['glyph'], x: number, y: number, s: number, ink: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = ink
  ctx.fillStyle = ink
  ctx.lineWidth = s * 0.09
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  switch (kind) {
    case 'trophy':
      ctx.moveTo(-s * 0.32, -s * 0.4)
      ctx.lineTo(s * 0.32, -s * 0.4)
      ctx.quadraticCurveTo(s * 0.3, s * 0.12, 0, s * 0.16)
      ctx.quadraticCurveTo(-s * 0.3, s * 0.12, -s * 0.32, -s * 0.4)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(-s * 0.36, -s * 0.2, s * 0.14, Math.PI / 2, (3 * Math.PI) / 2)
      ctx.moveTo(s * 0.36, -s * 0.34)
      ctx.arc(s * 0.36, -s * 0.2, s * 0.14, -Math.PI / 2, Math.PI / 2)
      ctx.stroke()
      ctx.fillRect(-s * 0.06, s * 0.14, s * 0.12, s * 0.18)
      ctx.fillRect(-s * 0.24, s * 0.3, s * 0.48, s * 0.1)
      break
    case 'dna':
      for (let i = 0; i <= 20; i++) {
        const t = i / 20
        const yy = -s * 0.45 + t * s * 0.9
        const xx = Math.sin(t * Math.PI * 2) * s * 0.28
        if (i === 0) ctx.moveTo(xx, yy)
        else ctx.lineTo(xx, yy)
      }
      ctx.stroke()
      ctx.beginPath()
      for (let i = 0; i <= 20; i++) {
        const t = i / 20
        const yy = -s * 0.45 + t * s * 0.9
        const xx = -Math.sin(t * Math.PI * 2) * s * 0.28
        if (i === 0) ctx.moveTo(xx, yy)
        else ctx.lineTo(xx, yy)
      }
      ctx.stroke()
      break
    case 'camera':
      ctx.roundRect(-s * 0.42, -s * 0.24, s * 0.84, s * 0.56, s * 0.1)
      ctx.fillRect(-s * 0.14, -s * 0.36, s * 0.28, s * 0.14)
      ctx.fill()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.beginPath()
      ctx.arc(0, s * 0.04, s * 0.17, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
      ctx.beginPath()
      ctx.arc(0, s * 0.04, s * 0.09, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'cube':
      ctx.moveTo(0, -s * 0.42)
      ctx.lineTo(s * 0.38, -s * 0.2)
      ctx.lineTo(s * 0.38, s * 0.24)
      ctx.lineTo(0, s * 0.46)
      ctx.lineTo(-s * 0.38, s * 0.24)
      ctx.lineTo(-s * 0.38, -s * 0.2)
      ctx.closePath()
      ctx.moveTo(-s * 0.38, -s * 0.2)
      ctx.lineTo(0, 0)
      ctx.lineTo(s * 0.38, -s * 0.2)
      ctx.moveTo(0, 0)
      ctx.lineTo(0, s * 0.46)
      ctx.stroke()
      break
    case 'network': {
      const pts = [
        [-0.34, -0.22], [0.06, -0.38], [0.36, -0.06], [0.1, 0.3], [-0.3, 0.26], [0, 0],
      ]
      const edges = [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [0, 1], [2, 3], [3, 4]]
      edges.forEach(([a, b]) => {
        ctx.moveTo(pts[a][0] * s, pts[a][1] * s)
        ctx.lineTo(pts[b][0] * s, pts[b][1] * s)
      })
      ctx.stroke()
      pts.forEach(([px, py], i) => {
        ctx.beginPath()
        ctx.arc(px * s, py * s, s * (i === 5 ? 0.11 : 0.075), 0, Math.PI * 2)
        ctx.fill()
      })
      break
    }
    case 'poster':
      ctx.roundRect(-s * 0.3, -s * 0.42, s * 0.6, s * 0.78, s * 0.05)
      ctx.stroke()
      ctx.fillRect(-s * 0.18, -s * 0.28, s * 0.36, s * 0.16)
      ctx.fillRect(-s * 0.18, -s * 0.04, s * 0.36, s * 0.05)
      ctx.fillRect(-s * 0.18, s * 0.07, s * 0.24, s * 0.05)
      ctx.fillRect(-s * 0.18, s * 0.18, s * 0.3, s * 0.05)
      break
    case 'cap':
      ctx.moveTo(-s * 0.48, -s * 0.06)
      ctx.lineTo(0, -s * 0.3)
      ctx.lineTo(s * 0.48, -s * 0.06)
      ctx.lineTo(0, s * 0.16)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-s * 0.26, s * 0.06)
      ctx.lineTo(-s * 0.26, s * 0.3)
      ctx.quadraticCurveTo(0, s * 0.44, s * 0.26, s * 0.3)
      ctx.lineTo(s * 0.26, s * 0.06)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(s * 0.4, -s * 0.02)
      ctx.lineTo(s * 0.4, s * 0.28)
      ctx.stroke()
      break
  }
  ctx.restore()
}

export function makeStickerTexture(st: Sticker) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE * SCALE
  const ctx = canvas.getContext('2d')!
  const draw = () => {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0)
    ctx.clearRect(0, 0, SIZE, SIZE)

    // die-cut white border with a soft drop shadow
    ctx.save()
    ctx.shadowColor = 'rgba(30, 40, 30, 0.35)'
    ctx.shadowBlur = 14
    ctx.shadowOffsetY = 4
    shapePath(ctx, st.shape, 14)
    ctx.fillStyle = '#fbfaf5'
    ctx.fill()
    ctx.restore()

    // coloured face
    shapePath(ctx, st.shape, 34)
    ctx.fillStyle = st.fill
    ctx.fill()

    // a faint print grain so the face is not a flat fill
    ctx.save()
    shapePath(ctx, st.shape, 34)
    ctx.clip()
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`
      ctx.fillRect(Math.random() * SIZE, Math.random() * SIZE, 2, 2)
    }
    // a glossy sweep across the top
    const g = ctx.createLinearGradient(0, 0, SIZE, SIZE)
    g.addColorStop(0, 'rgba(255,255,255,0.28)')
    g.addColorStop(0.45, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.restore()

    const pill = st.shape === 'pill'
    const c = SIZE / 2
    if (st.glyph) glyph(ctx, st.glyph, pill ? c - 150 : c, pill ? c : c - 86, pill ? 120 : 112, st.ink)

    ctx.fillStyle = st.ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const tx = pill ? c + 50 : c
    const [first, ...rest] = st.lines
    let size = pill ? 76 : 84
    ctx.font = `700 ${size}px "Fraunces Variable", Georgia, serif`
    while (ctx.measureText(first).width > (pill ? 250 : 330) && size > 40) {
      size -= 4
      ctx.font = `700 ${size}px "Fraunces Variable", Georgia, serif`
    }
    ctx.fillText(first, tx, pill ? c - 22 : c + 30)
    ctx.font = `700 ${pill ? 34 : 38}px "Manrope Variable", system-ui, sans-serif`
    rest.forEach((line, i) => {
      ctx.fillText(line.toUpperCase(), tx, (pill ? c + 40 : c + 96) + i * 40)
    })
  }
  draw()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  // Drawn at once with whatever font is available, so the scene never waits
  // on the web fonts; repainted the moment they arrive.
  if (!document.fonts.check('700 80px "Fraunces Variable"')) {
    Promise.all([document.fonts.load('700 80px "Fraunces Variable"'), document.fonts.load('700 36px "Manrope Variable"')])
      .then(() => {
        draw()
        tex.needsUpdate = true
      })
      .catch(() => undefined)
  }
  return tex
}
