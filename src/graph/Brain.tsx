// El cerebro: una esfera de notas dibujadas como flechas de Forth, girando, con sus enlaces.
// Se anima con refs dentro de requestAnimationFrame para no re-renderizar React en cada cuadro.
import { useEffect, useMemo, useRef } from 'react'
import type { MouseEvent as RMouseEvent, PointerEvent as RPointerEvent } from 'react'
import { DOMAINS, DOMAIN_BY_ID, NOTES, NOTE_BY_ID } from '../data/brain'
import { MEMBER_BY_ID } from '../data/org'
import { useStore } from '../store'

type V3 = [number, number, number]

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

// Centro de cada dominio repartido sobre la esfera; las notas se agrupan alrededor
const CENTERS: Record<string, V3> = Object.fromEntries(
  DOMAINS.map((d, i) => {
    const y = 1 - ((i + 0.5) / DOMAINS.length) * 2
    const r = Math.sqrt(1 - y * y)
    const th = i * 2.399963
    return [d.id, [Math.cos(th) * r, y, Math.sin(th) * r] as V3]
  }),
)

const rand = rng(7)
const POINTS: V3[] = NOTES.map((n) => {
  const c = CENTERS[n.domain]
  return norm([c[0] + (rand() - 0.5) * 0.75, c[1] + (rand() - 0.5) * 0.75, c[2] + (rand() - 0.5) * 0.75])
})
const CHUNKS: { p: V3; note: number }[] = NOTES.flatMap((_, i) =>
  [0, 1, 2, 3, 4].map(() => {
    const b = POINTS[i]
    const depth = 0.35 + rand() * 0.62
    const p = norm([b[0] + (rand() - 0.5) * 0.5, b[1] + (rand() - 0.5) * 0.5, b[2] + (rand() - 0.5) * 0.5])
    return { p: [p[0] * depth, p[1] * depth, p[2] * depth] as V3, note: i }
  }),
)
const INDEX = Object.fromEntries(NOTES.map((n, i) => [n.id, i])) as Record<string, number>
const LINKS: [number, number][] = []
for (const n of NOTES) for (const l of n.links) if (INDEX[n.id] < INDEX[l]) LINKS.push([INDEX[n.id], INDEX[l]])

const ARROW = 'M3.2 -3.2 L-3.4 -0.6 L-0.5 0.5 L0.6 3.4 Z'

export function Brain({ x, y, r, interactive }: { x: number; y: number; r: number; interactive: boolean }) {
  const geo = useRef({ x, y, r })
  geo.current = { x, y, r }
  const notesRef = useRef<(SVGGElement | null)[]>([])
  const chunkRef = useRef<(SVGCircleElement | null)[]>([])
  const linkRef = useRef<(SVGLineElement | null)[]>([])
  const labelRef = useRef<(SVGTextElement | null)[]>([])
  const domRef = useRef<(SVGTextElement | null)[]>([])
  const ringRef = useRef<SVGCircleElement>(null)
  const glowRef = useRef<SVGCircleElement>(null)

  const sel = useStore((s) => s.sel)
  const hoverNote = useStore((s) => s.hoverNote)
  const ask = useStore((s) => s.ask)
  const select = useStore((s) => s.select)
  const setHoverNote = useStore((s) => s.setHoverNote)

  // Notas resaltadas según lo que el usuario mira
  const lit = useMemo(() => {
    const s = new Set<string>()
    if (sel?.kind === 'note') {
      s.add(sel.id)
      for (const l of NOTE_BY_ID[sel.id].links) s.add(l)
    } else if (sel?.kind === 'member' || sel?.kind === 'sop') {
      for (const k of MEMBER_BY_ID[sel.id].kb) s.add(k)
    }
    if (ask) for (const c of ask.cites) s.add(c)
    if (hoverNote) s.add(hoverNote)
    return s
  }, [sel, ask, hoverNote])
  const litRef = useRef(lit)
  litRef.current = lit
  const focusId = sel?.kind === 'note' ? sel.id : hoverNote
  const focusRef = useRef(focusId)
  focusRef.current = focusId

  // Giro con el mouse o el dedo; vx/vy guardan la inercia al soltar
  const spin = useRef({ rot: 0.6, tilt: -0.32, vx: 0, vy: 0, down: false, moved: 0, lx: 0, ly: 0, lt: 0 })

  const onPointerDown = (e: RPointerEvent) => {
    if (e.button !== 0) return
    const s = spin.current
    s.down = true
    s.moved = 0
    s.lx = e.clientX
    s.ly = e.clientY
    s.lt = performance.now()
    s.vx = 0
    s.vy = 0
    document.body.classList.add('is-spinning')
    // Radio de la esfera en pantalla, para que arrastrar se sienta como tomarla
    const box = ringRef.current?.getBoundingClientRect()
    const px = box ? Math.max(40, box.width / 2) : 120
    const move = (ev: PointerEvent) => {
      const now = performance.now()
      const dx = ev.clientX - s.lx
      const dy = ev.clientY - s.ly
      s.moved += Math.abs(dx) + Math.abs(dy)
      s.rot += dx / px
      s.tilt = Math.max(-1.25, Math.min(1.25, s.tilt - dy / px))
      const dt = Math.max(0.008, (now - s.lt) / 1000)
      s.vx = dx / px / dt
      s.vy = -dy / px / dt
      s.lx = ev.clientX
      s.ly = ev.clientY
      s.lt = now
    }
    const up = () => {
      s.down = false
      // Si la última muestra es vieja, el usuario soltó quieto: sin inercia
      if (performance.now() - s.lt > 80) {
        s.vx = 0
        s.vy = 0
      }
      document.body.classList.remove('is-spinning')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  // Un arrastre no cuenta como clic (no abre el cerebro ni la nota)
  const onClickCapture = (e: RMouseEvent) => {
    if (spin.current.moved > 5) {
      e.stopPropagation()
      e.preventDefault()
    }
  }

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const proj = new Float32Array(NOTES.length * 3)
    const s = spin.current

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const { x: cx, y: cy, r } = geo.current
      if (!s.down) {
        s.rot += s.vx * dt
        s.tilt = Math.max(-1.25, Math.min(1.25, s.tilt + s.vy * dt))
        const decay = Math.exp(-dt * 2.6)
        s.vx *= decay
        s.vy *= decay
        if (!reduced) s.rot += dt * (r > 150 ? 0.07 : 0.16)
      }
      const rot = s.rot
      const ct = Math.cos(s.tilt)
      const st = Math.sin(s.tilt)
      const cr = Math.cos(rot)
      const sr = Math.sin(rot)
      const P = (v: V3) => {
        const x1 = v[0] * cr + v[2] * sr
        const z1 = -v[0] * sr + v[2] * cr
        const y1 = v[1] * ct - z1 * st
        const z2 = v[1] * st + z1 * ct
        return [cx + x1 * r, cy + y1 * r, z2] as const
      }
      const lit = litRef.current
      const any = lit.size > 0
      const big = r > 150
      const k = Math.max(0.55, Math.min(2.3, r / 110))

      NOTES.forEach((n, i) => {
        const [px, py, pz] = P(POINTS[i])
        proj[i * 3] = px
        proj[i * 3 + 1] = py
        proj[i * 3 + 2] = pz
        const el = notesRef.current[i]
        if (!el) return
        const on = lit.has(n.id)
        const depth = (pz + 1) / 2
        const sc = k * (0.55 + depth * 0.6) * (on ? 1.8 : 1)
        el.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${sc.toFixed(2)})`)
        el.style.opacity = String(any ? (on ? 1 : 0.12 + depth * 0.18) : 0.25 + depth * 0.75)
        const lb = labelRef.current[i]
        if (lb) {
          const show = big && on
          lb.style.opacity = show ? String(0.5 + depth * 0.5) : '0'
          lb.setAttribute('x', (px + 9).toFixed(1))
          lb.setAttribute('y', (py + 4).toFixed(1))
        }
      })
      CHUNKS.forEach((c, i) => {
        const el = chunkRef.current[i]
        if (!el) return
        const [px, py, pz] = P(c.p)
        el.setAttribute('cx', px.toFixed(1))
        el.setAttribute('cy', py.toFixed(1))
        const on = lit.has(NOTES[c.note].id)
        el.style.opacity = String(any ? (on ? 0.9 : 0.08) : 0.2 + ((pz + 1) / 2) * 0.55)
      })
      LINKS.forEach(([a, b], i) => {
        const el = linkRef.current[i]
        if (!el) return
        el.setAttribute('x1', proj[a * 3].toFixed(1))
        el.setAttribute('y1', proj[a * 3 + 1].toFixed(1))
        el.setAttribute('x2', proj[b * 3].toFixed(1))
        el.setAttribute('y2', proj[b * 3 + 1].toFixed(1))
        const depth = (proj[a * 3 + 2] + proj[b * 3 + 2] + 2) / 4
        const on = lit.has(NOTES[a].id) && lit.has(NOTES[b].id)
        const touch = focusRef.current && (NOTES[a].id === focusRef.current || NOTES[b].id === focusRef.current)
        el.style.opacity = String(touch ? 0.95 : on ? 0.6 : any ? 0.05 : (big ? 0.1 : 0.06) + depth * (big ? 0.32 : 0.2))
        el.style.stroke = touch || on ? '#FFFFFF' : ''
      })
      DOMAINS.forEach((d, i) => {
        const el = domRef.current[i]
        if (!el) return
        const [px, py, pz] = P(CENTERS[d.id])
        const out = 1.02
        el.setAttribute('x', (cx + (px - cx) * out).toFixed(1))
        el.setAttribute('y', (cy + (py - cy) * out).toFixed(1))
        el.style.opacity = big ? String(Math.max(0, pz * 0.9)) : '0'
      })
      ringRef.current?.setAttribute('r', (r * 1.08).toFixed(1))
      ringRef.current?.setAttribute('cx', cx.toFixed(1))
      ringRef.current?.setAttribute('cy', cy.toFixed(1))
      glowRef.current?.setAttribute('r', (r * 1.7).toFixed(1))
      glowRef.current?.setAttribute('cx', cx.toFixed(1))
      glowRef.current?.setAttribute('cy', cy.toFixed(1))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <g className={`brain${interactive ? ' is-open' : ''}`} onPointerDown={onPointerDown} onClickCapture={onClickCapture}>
      <circle ref={glowRef} fill="url(#brainGlow)" className="brain__glow" />
      <circle ref={ringRef} className="brain__ring" />
      <g className="brain__links">
        {LINKS.map((_, i) => (
          <line key={i} ref={(el) => void (linkRef.current[i] = el)} />
        ))}
      </g>
      <g className="brain__chunks">
        {CHUNKS.map((c, i) => (
          <circle key={i} r={0.9} fill={DOMAIN_BY_ID[NOTES[c.note].domain].color} ref={(el) => void (chunkRef.current[i] = el)} />
        ))}
      </g>
      <g className="brain__notes">
        {NOTES.map((n, i) => (
          <g
            key={n.id}
            ref={(el) => void (notesRef.current[i] = el)}
            onClick={interactive ? (e) => (e.stopPropagation(), select({ kind: 'note', id: n.id })) : undefined}
            onMouseEnter={interactive ? () => setHoverNote(n.id) : undefined}
            onMouseLeave={interactive ? () => setHoverNote(null) : undefined}
          >
            <circle r={6} fill="transparent" />
            <path d={ARROW} fill={DOMAIN_BY_ID[n.domain].color} stroke={DOMAIN_BY_ID[n.domain].color} strokeWidth={0.9} strokeLinejoin="round" />
          </g>
        ))}
      </g>
      <g className="brain__labels">
        {NOTES.map((n, i) => (
          <text key={n.id} ref={(el) => void (labelRef.current[i] = el)} style={{ opacity: 0 }}>
            {n.title}
          </text>
        ))}
        {DOMAINS.map((d, i) => (
          <text key={d.id} className="brain__domain" textAnchor="middle" fill={d.color} ref={(el) => void (domRef.current[i] = el)} style={{ opacity: 0 }}>
            /{d.folder}
          </text>
        ))}
      </g>
    </g>
  )
}
