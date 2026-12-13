import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, type Variants } from 'motion/react'
import { PROFILE, TIMELINE, PROJECTS, AWARDS, TOOLKIT } from '../data/content'
import { rig } from '../rig'
import { onSceneReady } from './Loader'

/*
 * The scrollable page in front of the 3D scene. Every element with data-shot
 * is a camera stop (see scroll.ts); the order here is the order of the shots
 * in CameraRig: timeline entries, then projects, then recognition, then contact.
 */

const EASE = [0.22, 1, 0.36, 1] as const
const group: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } }
const item: Variants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE } },
}
const inView = { once: true, margin: '-14% 0px -14% 0px' } as const

function scrollToId(id: string) {
  return (e: React.MouseEvent) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (el) rig.scrollTo(el)
  }
}

/* ------------------------------------------------------------------ hero */

/**
 * A small glowing line under the cell saying it was made here, by hand. Its
 * glow takes the cell's own colour in each mode. On desktop the scene moves it
 * every frame to sit just below the cell (see SignatureAnchor); on a phone it
 * rests at the foot of the opening screen, among the flagella.
 */
function Signature({ show }: { show: boolean }) {
  return (
    <div
      className="signature"
      ref={(el) => {
        rig.signature = el
      }}
    >
      <motion.span
        className="sig"
        initial={{ opacity: 0, y: 10 }}
        animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        transition={{ delay: 1.4, duration: 1.3, ease: EASE }}
      >
        <svg className="sig-star" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 0C12.9 7.6 16.4 11.1 24 12 16.4 12.9 12.9 16.4 12 24 11.1 16.4 7.6 12.9 0 12 7.6 11.1 11.1 7.6 12 0Z" />
        </svg>
        <span className="sig-words">Handcrafted by me</span>
      </motion.span>
    </div>
  )
}

export function Hero() {
  const ref = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => onSceneReady(() => setReady(true)), [])
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const opacity = useTransform(scrollYProgress, [0, 0.45], [1, 0])
  const blur = useTransform(scrollYProgress, [0, 0.45], ['blur(0px)', 'blur(14px)'])
  const titleY = useTransform(scrollYProgress, [0, 1], [0, -140])
  const spacing = useTransform(scrollYProgress, [0, 0.6], ['-0.02em', '0.18em'])
  const cue = useTransform(scrollYProgress, [0, 0.12], [1, 0])
  const state = ready ? 'show' : 'hidden'
  const rise = (delay: number): Variants => ({
    hidden: { opacity: 0, y: 18 },
    show: { opacity: 1, y: 0, transition: { delay, duration: 1, ease: EASE } },
  })

  return (
    <section className="hero" id="top" ref={ref}>
      <motion.div className="hero-inner" style={{ opacity, filter: blur }}>
        <motion.p className="eyebrow" initial="hidden" animate={state} variants={rise(0.55)}>
          {PROFILE.kicker}
        </motion.p>
        <motion.h1 className="hero-title" style={{ y: titleY, letterSpacing: spacing }}>
          {['Prince', 'Kumar'].map((w, i) => (
            <motion.span
              key={w}
              className={i ? 'it' : undefined}
              initial={{ opacity: 0, y: 60, rotateX: -40 }}
              animate={ready ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 0, y: 60, rotateX: -40 }}
              transition={{ delay: 0.35 + i * 0.12, duration: 1.2, ease: EASE }}
            >
              {w}
            </motion.span>
          ))}
        </motion.h1>
        <motion.div className="hero-row" initial="hidden" animate={state} variants={rise(0.8)}>
          <p className="hero-lede">{PROFILE.lede}</p>
          <div className="hero-actions">
            <a className="btn btn-solid" href="#work" onClick={scrollToId('work')}>
              See my work
            </a>
            <a className="btn" href={PROFILE.resumeResearch} target="_blank" rel="noreferrer">
              Research CV
            </a>
            <a className="btn" href={PROFILE.resumeSoftware} target="_blank" rel="noreferrer">
              Software CV
            </a>
          </div>
        </motion.div>
        <motion.ul className="hero-stats" initial="hidden" animate={state} variants={{ show: { transition: { staggerChildren: 0.1, delayChildren: 1 } } }}>
          {PROFILE.stats.map((s) => (
            <motion.li key={s.label} variants={item}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </motion.li>
          ))}
        </motion.ul>
        <Signature show={ready} />
      </motion.div>
      <motion.div className="scroll-cue" style={{ opacity: cue }} aria-hidden="true">
        <span className="scroll-cue-track">
          <span />
        </span>
      </motion.div>
    </section>
  )
}

/* ------------------------------------------------------------------ journey */

export function Journey() {
  return (
    <section className="journey" id="journey">
      <motion.header className="section-head" initial="hidden" whileInView="show" viewport={inView} variants={group}>
        <motion.p className="eyebrow" variants={item}>
          Surface markers
        </motion.p>
        <motion.h2 variants={item}>
          Journey<em>.</em>
        </motion.h2>
        <motion.p className="section-sub" variants={item}>
          Every sticker on the cell is a stop. Scroll and the microscope finds it.
        </motion.p>
      </motion.header>
      <ol className="timeline">
        {TIMELINE.map((e, i) => (
          <motion.li key={e.title} className="tl" initial="hidden" whileInView="show" viewport={inView} variants={group}>
            <motion.span className="tl-dot" variants={item} style={{ background: e.sticker.fill }} />
            <div className="tl-card" data-shot={i}>
              <motion.p className="tl-period" variants={item}>
                <span>{String(i + 1).padStart(2, '0')}</span> {e.period}
              </motion.p>
              <motion.h3 variants={item}>{e.title}</motion.h3>
              <motion.p className="tl-place" variants={item}>
                {e.place}
              </motion.p>
              <motion.ul className="tl-points" variants={item}>
                {e.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </motion.ul>
              {e.tags && (
                <motion.ul className="chips" variants={item}>
                  {e.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </motion.ul>
              )}
            </div>
          </motion.li>
        ))}
      </ol>
    </section>
  )
}

/* ------------------------------------------------------------------ projects */

/** The address a project lives at, for the window's address bar. */
function addressOf(p: (typeof PROJECTS)[number]) {
  const link = p.links.find((l) => l.label.startsWith('Live')) ?? p.links[0]
  if (!link) return 'research · local'
  const u = new URL(link.href)
  return (u.host + u.pathname).replace(/\/$/, '').replace(/^www\./, '')
}

/**
 * A project screenshot shown in a small browser window. It tilts toward the
 * pointer with a moving glare, and a tall page scrolls slowly while hovered,
 * as if someone were reading it.
 */
function Shot({ project, index }: { project: (typeof PROJECTS)[number]; index: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const move = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--ry', `${(x - 0.5) * 9}deg`)
    el.style.setProperty('--rx', `${(0.5 - y) * 7}deg`)
    el.style.setProperty('--gx', `${x * 100}%`)
    el.style.setProperty('--gy', `${y * 100}%`)
  }
  const leave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--rx', '0deg')
  }
  return (
    <div className="shot" ref={ref} onPointerMove={move} onPointerLeave={leave}>
      <div className="shot-bar">
        <span className="shot-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="shot-url">{addressOf(project)}</span>
        <span className="shot-no">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <div className="shot-view">
        <img src={project.image} alt={`${project.name}, screenshot`} loading="lazy" />
        <span className="shot-glare" aria-hidden="true" />
      </div>
    </div>
  )
}

export function Inside() {
  return (
    <section className="inside" id="work">
      <motion.div className="dive" initial="hidden" whileInView="show" viewport={{ once: true, margin: '-30% 0px' }} variants={group}>
        <motion.p className="eyebrow" variants={item}>
          Through the membrane
        </motion.p>
        <motion.h2 variants={item}>
          Now, let&rsquo;s go <em>inside.</em>
        </motion.h2>
        <motion.p className="section-sub" variants={item}>
          Five projects, read along the chromosome.
        </motion.p>
      </motion.div>
      <div className="works">
        {PROJECTS.map((p, j) => (
          <motion.article key={p.name} className="work" initial="hidden" whileInView="show" viewport={inView} variants={group}>
            <motion.div className="work-shot-wrap" data-shot={TIMELINE.length + j} variants={item}>
              <Shot project={p} index={j} />
            </motion.div>
            <div className="work-body">
            <motion.p className="work-year" variants={item}>
              {p.year}
            </motion.p>
            <motion.h3 variants={item}>{p.name}</motion.h3>
            <motion.p className="work-kind" variants={item}>
              {p.kind}
            </motion.p>
            <motion.p className="work-summary" variants={item}>
              {p.summary}
            </motion.p>
            <motion.ul className="work-facts" variants={item}>
              {p.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </motion.ul>
            <motion.p className="work-stack" variants={item}>
              {p.stack}
            </motion.p>
            {p.links.length > 0 && (
              <motion.div className="work-links" variants={item}>
                {p.links.map((l) => (
                  <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
                    {l.label} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </motion.div>
            )}
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ recognition */

export function Recognition() {
  return (
    <section className="recognition">
      <motion.div className="panel" data-shot={TIMELINE.length + PROJECTS.length} initial="hidden" whileInView="show" viewport={inView} variants={group}>
        <motion.p className="eyebrow" variants={item}>
          Back outside
        </motion.p>
        <motion.h2 variants={item}>
          Recognition<em>.</em>
        </motion.h2>
        <motion.ul className="awards" variants={item}>
          {AWARDS.map((a) => (
            <li key={a.title}>
              {a.href ? (
                <a href={a.href} target="_blank" rel="noreferrer">
                  {a.title} <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <strong>{a.title}</strong>
              )}
              <span>{a.note}</span>
            </li>
          ))}
        </motion.ul>
        <motion.div className="toolkit" variants={item}>
          {TOOLKIT.map((g) => (
            <div key={g.group}>
              <p>{g.group}</p>
              <ul className="chips">
                {g.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </motion.div>
      </motion.div>
    </section>
  )
}

/* ------------------------------------------------------------------ contact */

export function Contact() {
  return (
    <section className="contact" id="contact">
      <motion.div className="contact-inner" data-shot={TIMELINE.length + PROJECTS.length + 1} initial="hidden" whileInView="show" viewport={inView} variants={group}>
        <motion.p className="eyebrow" variants={item}>
          Say hello
        </motion.p>
        <motion.h2 variants={item}>
          Let&rsquo;s build <em>something.</em>
        </motion.h2>
        <motion.p className="section-sub" variants={item}>
          Always up for a conversation about bioinformatics, data pipelines, 3D art, or a good Ghibli film.
        </motion.p>
        <motion.div className="contact-links" variants={item}>
          <a className="btn btn-solid" href={`mailto:${PROFILE.email}`}>
            {PROFILE.email}
          </a>
          <a className="btn" href={PROFILE.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a className="btn" href={PROFILE.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a className="btn" href={PROFILE.phoneHref}>
            Call
          </a>
        </motion.div>
        <motion.p className="now" variants={item}>
          <span className="pulse" aria-hidden="true" /> {PROFILE.now}
        </motion.p>
      </motion.div>
    </section>
  )
}
