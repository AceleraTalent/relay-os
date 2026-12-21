import { useMemo } from 'react'
import { AREA_BY_ID, MEMBER_BY_ID } from '../data/org'
import { NOTE_BY_ID } from '../data/brain'
import { useStore } from '../store'
import { useAgentes } from '../agentes'
import { Brain } from './Brain'
import { EDGES, H, NODES, NODE_BY_ID, W, introLayout, layoutFor, related } from './model'
import type { GNode, Pos } from './model'
import { useTween } from './useTween'

const INTRO = introLayout()
const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Corta una etiqueta en dos líneas de ~22 caracteres
function wrap(s: string, max = 22): string[] {
  if (s.length <= max) return [s]
  const words = s.split(' ')
  const lines: string[] = ['']
  for (const w of words) {
    const cur = lines[lines.length - 1]
    if ((cur + ' ' + w).trim().length > max && lines.length < 2) lines.push(w)
    else lines[lines.length - 1] = (cur + ' ' + w).trim()
  }
  if (lines[1] && lines[1].length > max) lines[1] = lines[1].slice(0, max - 1) + '…'
  return lines
}

const ARROW = 'M5.6 -5.6 L-6 -1.1 L-0.9 0.9 L1.1 6 Z'

function NodeShape({ n, p, lit, dim }: { n: GNode; p: Pos; lit: boolean; dim: boolean }) {
  const color = n.area ? AREA_BY_ID[n.area].color : '#B0E5EE'
  const k = p.s * (lit ? 1.12 : 1)
  switch (n.kind) {
    case 'pillar':
      return (
        <g transform={`scale(${k})`}>
          <circle r={27} className="n-pillar__halo" stroke={color} />
          <circle r={21} className="n-pillar" stroke={color} />
          <g stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round">
            <circle cx={-3.5} cy={-3} r={3.6} />
            <path d="M-10 8c0-4 3-6.5 6.5-6.5S3 4 3 8" />
            <circle cx={5.5} cy={-4.5} r={2.8} opacity={0.7} />
            <path d="M5 1.5c3 0 6 2 6 5.5" opacity={0.7} />
          </g>
        </g>
      )
    case 'sop':
      return (
        <g transform={`scale(${k})`}>
          <rect x={-7} y={-7} width={14} height={14} rx={3.5} className="n-sop" stroke={color} />
          <path d="M-3.5 -2.5h7M-3.5 0.5h7M-3.5 3.5h4" stroke={color} strokeWidth={1.2} strokeLinecap="round" opacity={dim ? 0.5 : 0.9} />
        </g>
      )
    case 'agent':
      return (
        <g transform={`scale(${k})`}>
          <circle r={11} className="n-agent" />
          <path d={ARROW} transform="scale(0.78)" className="n-agent__arrow" />
        </g>
      )
    case 'human':
      return (
        <g transform={`scale(${k})`}>
          <circle r={11} className="n-human" />
          <circle cy={-3} r={3} className="n-human__ico" />
          <path d="M-5.5 6c0-3.4 2.4-5.4 5.5-5.4S5.5 2.6 5.5 6" className="n-human__ico" />
        </g>
      )
    case 'tool':
      return (
        <g transform={`scale(${k})`}>
          <path d="M0 -9 L7.8 -4.5 L7.8 4.5 L0 9 L-7.8 4.5 L-7.8 -4.5 Z" className="n-tool" />
          <circle r={2.2} className="n-tool__dot" />
        </g>
      )
  }
}

export function Graph() {
  const view = useStore((s) => s.view)
  const pillar = useStore((s) => s.pillar)
  const sel = useStore((s) => s.sel)
  const hovered = useStore((s) => s.hovered)
  const hidden = useStore((s) => s.hidden)
  const ask = useStore((s) => s.ask)
  const setHovered = useStore((s) => s.setHovered)
  const select = useStore((s) => s.select)
  const openPillar = useStore((s) => s.openPillar)
  const openBrain = useStore((s) => s.openBrain)
  // Agentes que están trabajando ahora mismo
  const runs = useAgentes((s) => s.runs)
  const running = useMemo(() => new Set(runs.filter((r) => r.status === 'corriendo').map((r) => r.member)), [runs])

  const target = useMemo(() => layoutFor(view, pillar), [view, pillar])
  const L = useTween(target, INTRO, reducedMotion)

  // Nodo en foco: el que está bajo el cursor o el seleccionado
  const selNode =
    sel?.kind === 'member' ? `a:${sel.id}`
    : sel?.kind === 'sop' ? `s:${sel.id}`
    : sel?.kind === 'tool' ? `t:${sel.id}`
    : sel?.kind === 'pillar' && view === 'radial' ? `p:${sel.id}`
    : null
  const focus = hovered ?? selNode

  // Agentes que usaron las notas citadas en la última respuesta
  const beamMembers = useMemo(() => {
    if (!ask) return [] as string[]
    const s = new Set<string>()
    for (const c of ask.cites) for (const m of NOTE_BY_ID[c].usedBy) s.add(m)
    return [...s]
  }, [ask])

  // Lo que queda encendido: la cadena del nodo en foco, o la de quienes respondieron
  const rel = useMemo(() => {
    if (focus) return related(focus)
    if (!beamMembers.length) return null
    const s = new Set<string>()
    for (const m of beamMembers) for (const id of related(`a:${m}`)) s.add(id)
    return s
  }, [focus, beamMembers])

  const vis = (n: GNode) => !hidden[n.kind]

  return (
    <svg className="graph" viewBox={L.vb.map((v) => v.toFixed(1)).join(' ')} preserveAspectRatio="xMidYMid meet" onMouseLeave={() => setHovered(null)}>
      <defs>
        <radialGradient id="brainGlow">
          <stop offset="0%" stopColor="#3A38FF" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#3A38FF" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#3A38FF" stopOpacity="0" />
        </radialGradient>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" className="grid-line" />
        </pattern>
      </defs>

      <rect x={-600} y={-600} width={W + 1200} height={H + 1200} fill="url(#grid)" className="grid" />

      <g className={`rings${view === 'radial' ? ' is-on' : ''}`}>
        {[168, 252, 330, 408].map((r) => (
          <circle key={r} cx={W / 2} cy={H / 2} r={r} />
        ))}
      </g>

      <g className="edges">
        {EDGES.map((e) => {
          const a = L.nodes[e.a]
          const b = L.nodes[e.b]
          const na = NODE_BY_ID[e.a]
          const nb = NODE_BY_ID[e.b]
          if (!vis(na) || !vis(nb)) return null
          const o = Math.min(a.o, b.o)
          if (o < 0.02) return null
          const on = !!rel && rel.has(e.a) && rel.has(e.b)
          const color = nb.area ? AREA_BY_ID[nb.area].color : '#B0E5EE'
          let d: string
          if (e.kind === 'flow' && view === 'pillar') {
            const my = (a.y + b.y) / 2 + 40
            d = `M${a.x} ${a.y}C${a.x} ${my} ${b.x} ${my - 30} ${b.x} ${b.y}`
          } else if (e.kind === 'uses' && view === 'radial') {
            const mx = (a.x + b.x) / 2
            const my = (a.y + b.y) / 2
            const cx = mx + (W / 2 - mx) * 0.12
            const cy = my + (H / 2 - my) * 0.12
            d = `M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`
          } else d = `M${a.x} ${a.y}L${b.x} ${b.y}`
          return (
            <path
              key={e.id}
              d={d}
              className={`edge edge--${e.kind}${on ? ' is-on' : ''}${rel && !on ? ' is-dim' : ''}`}
              style={{ opacity: o, stroke: e.kind === 'uses' && !on ? undefined : color }}
            />
          )
        })}
        {/* Haz que une el cerebro con el área enfocada */}
        {view === 'pillar' && (
          <path
            className="edge edge--core"
            d={`M${L.brain.x} ${L.brain.y}L${L.nodes[`p:${pillar}`].x} ${L.nodes[`p:${pillar}`].y}`}
            style={{ stroke: AREA_BY_ID[pillar].color }}
          />
        )}
        {view === 'radial' &&
          ['mkt', 'lds', 'cnt', 'fin', 'est', 'ops'].map((id) => {
            const p = L.nodes[`p:${id}`]
            return <path key={id} className="edge edge--core" d={`M${L.brain.x} ${L.brain.y}L${p.x} ${p.y}`} style={{ opacity: p.o * 0.6, stroke: AREA_BY_ID[id as 'mkt'].color }} />
          })}
      </g>

      <g onClick={(e) => { if (view !== 'brain') { e.stopPropagation(); openBrain() } }} className={view !== 'brain' ? 'brain-hit' : undefined}>
        <Brain x={L.brain.x} y={L.brain.y} r={L.brain.r} interactive={view === 'brain'} />
      </g>

      <g className="nodes">
        {NODES.map((n) => {
          const p = L.nodes[n.id]
          if (!vis(n) || p.o < 0.02) return null
          const busy = n.kind === 'agent' && running.has(n.ref)
          const lit = (!!rel && rel.has(n.id)) || busy
          const dim = !!rel && !lit
          const isSel = n.id === selNode || (sel?.kind === 'pillar' && n.id === `p:${sel.id}`)
          const radialLabel = view === 'radial' && n.kind !== 'pillar'
          const showLabel = p.label > 0 || n.id === hovered || (lit && !(radialLabel && n.kind === 'sop'))
          const below = n.kind === 'sop' || n.kind === 'pillar'
          const lines = wrap(n.label, n.kind === 'sop' ? 20 : 24)
          const off = n.kind === 'pillar' ? 40 * p.s : 22 * p.s
          return (
            <g
              key={n.id}
              className={`node node--${n.kind}${lit ? ' is-lit' : ''}${dim ? ' is-dim' : ''}${isSel ? ' is-sel' : ''}${busy ? ' is-busy' : ''}`}
              transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
              style={{ opacity: p.o * (dim ? 0.28 : 1) }}
              onMouseEnter={() => setHovered(n.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={(e) => {
                e.stopPropagation()
                if (n.kind === 'pillar') openPillar(n.ref as 'mkt')
                else if (n.kind === 'sop') select({ kind: 'sop', id: n.ref })
                else if (n.kind === 'tool') select({ kind: 'tool', id: n.ref })
                else select({ kind: 'member', id: n.ref })
              }}
            >
              <circle r={Math.max(16, 26 * p.s)} fill="transparent" />
              {busy && (
                <g className="n-run" style={{ stroke: n.area ? AREA_BY_ID[n.area].color : undefined }}>
                  <circle r={15 * p.s} />
                  <circle r={15 * p.s} className="n-run__wave" />
                </g>
              )}
              <NodeShape n={n} p={p} lit={lit} dim={dim} />
              {showLabel && radialLabel && (() => {
                // En la vista general las etiquetas salen como rayos para no encimarse
                const ang = (Math.atan2(p.y - H / 2, p.x - W / 2) * 180) / Math.PI
                const flip = Math.cos((ang * Math.PI) / 180) < 0
                const label = n.label.length > 30 ? n.label.slice(0, 29) + '…' : n.label
                return (
                  <text
                    className={`node__label node__label--${n.kind}`}
                    transform={`rotate(${(flip ? ang + 180 : ang).toFixed(1)})`}
                    x={(flip ? -1 : 1) * (n.kind === 'sop' ? 12 : 17)}
                    y={4}
                    textAnchor={flip ? 'end' : 'start'}
                  >
                    {label}
                  </text>
                )
              })()}
              {showLabel && !radialLabel && (
                <text
                  className={`node__label node__label--${n.kind}`}
                  textAnchor="middle"
                  y={below ? off + 6 : -off}
                  fill={n.kind === 'pillar' && n.area ? AREA_BY_ID[n.area].color : undefined}
                >
                  {(below ? lines : lines.slice().reverse()).map((l, i) => (
                    <tspan key={i} x={0} dy={i === 0 ? 0 : below ? 13 : -13}>
                      {l}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          )
        })}
      </g>
      {/* Agentes trabajando: un haz continuo del cerebro a cada uno */}
      {running.size > 0 && (
        <g className="beams beams--run">
          {[...running].map((m, i) => {
            const a = L.nodes[`a:${m}`]
            const target = a.o > 0.1 ? a : L.nodes[`p:${MEMBER_BY_ID[m].area}`]
            const d = `M${L.brain.x} ${L.brain.y}L${target.x} ${target.y}`
            return (
              <g key={m} style={{ stroke: AREA_BY_ID[MEMBER_BY_ID[m].area].color }}>
                <path className="beam" d={d} />
                <path className="beam beam--comet" pathLength={100} d={d} style={{ animationDelay: `${i * 0.2}s` }} />
              </g>
            )
          })}
        </g>
      )}
      {/* Haces de recuperación: del cerebro a quien usa las notas citadas */}
      {ask && (
        <g className="beams" key={ask.at}>
          {beamMembers.map((m, i) => {
            const target = view === 'brain' ? L.nodes[`p:${MEMBER_BY_ID[m].area}`] : L.nodes[`a:${m}`].o > 0.1 ? L.nodes[`a:${m}`] : L.nodes[`p:${MEMBER_BY_ID[m].area}`]
            return (
              <g key={m} style={{ stroke: AREA_BY_ID[MEMBER_BY_ID[m].area].color }}>
                <path className="beam" d={`M${L.brain.x} ${L.brain.y}L${target.x} ${target.y}`} />
                <path className="beam beam--comet" pathLength={100} d={`M${L.brain.x} ${L.brain.y}L${target.x} ${target.y}`} style={{ animationDelay: `${i * 0.15}s` }} />
              </g>
            )
          })}
        </g>
      )}

    </svg>
  )
}
