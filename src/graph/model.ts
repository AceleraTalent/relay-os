// Grafo derivado de la organización: nodos, aristas y posiciones para cada vista.
import { AREAS, MEMBERS, TOOLS, MEMBER_BY_ID } from '../data/org'
import type { AreaId } from '../data/org'
import type { Kind, View } from '../store'

export interface GNode {
  id: string
  kind: Kind
  area: AreaId | null
  label: string
  ref: string
}

export interface GEdge {
  id: string
  a: string
  b: string
  kind: 'flow' | 'exec' | 'uses'
}

export const NODES: GNode[] = [
  ...AREAS.map((a) => ({ id: `p:${a.id}`, kind: 'pillar' as const, area: a.id, label: a.name, ref: a.id })),
  ...MEMBERS.map((x) => ({ id: `s:${x.id}`, kind: 'sop' as const, area: x.area, label: x.sop.name, ref: x.id })),
  ...MEMBERS.map((x) => ({ id: `a:${x.id}`, kind: x.kind === 'human' ? ('human' as const) : ('agent' as const), area: x.area, label: x.name, ref: x.id })),
  ...TOOLS.map((t) => ({ id: `t:${t.id}`, kind: 'tool' as const, area: null, label: t.name, ref: t.id })),
]

export const NODE_BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<string, GNode>

export const EDGES: GEdge[] = [
  ...MEMBERS.map((x) => ({ id: `f:${x.id}`, a: `s:${x.id}`, b: `p:${x.area}`, kind: 'flow' as const })),
  ...MEMBERS.map((x) => ({ id: `e:${x.id}`, a: `a:${x.id}`, b: `s:${x.id}`, kind: 'exec' as const })),
  ...MEMBERS.flatMap((x) => x.tools.map((t) => ({ id: `u:${x.id}:${t}`, a: `t:${t}`, b: `a:${x.id}`, kind: 'uses' as const }))),
]

// Áreas en las que se usa cada herramienta
export const TOOL_AREAS: Record<string, AreaId[]> = {}
for (const x of MEMBERS)
  for (const t of x.tools) {
    const list = (TOOL_AREAS[t] ||= [])
    if (!list.includes(x.area)) list.push(x.area)
  }

// Conjunto de nodos relacionados con un nodo (para resaltar la cadena completa)
export function related(id: string): Set<string> {
  const out = new Set<string>([id])
  const n = NODE_BY_ID[id]
  if (!n) return out
  if (n.kind === 'pillar') {
    for (const x of MEMBERS.filter((m) => m.area === n.ref)) {
      out.add(`s:${x.id}`)
      out.add(`a:${x.id}`)
      for (const t of x.tools) out.add(`t:${t}`)
    }
  } else if (n.kind === 'sop' || n.kind === 'agent' || n.kind === 'human') {
    const x = MEMBER_BY_ID[n.ref]
    out.add(`s:${x.id}`)
    out.add(`a:${x.id}`)
    out.add(`p:${x.area}`)
    for (const t of x.tools) out.add(`t:${t}`)
  } else if (n.kind === 'tool') {
    for (const x of MEMBERS.filter((m) => m.tools.includes(n.ref))) {
      out.add(`a:${x.id}`)
      out.add(`s:${x.id}`)
      out.add(`p:${x.area}`)
    }
  }
  return out
}

// ——— Posiciones. Lienzo lógico de 1200 × 900.
export const W = 1200
export const H = 900
const CX = W / 2
const CY = H / 2

export interface Pos {
  x: number
  y: number
  s: number // escala del nodo
  o: number // opacidad
  label: number // 0 oculta, 1 visible
}

export interface Layout {
  nodes: Record<string, Pos>
  brain: { x: number; y: number; r: number }
  vb: [number, number, number, number] // encuadre de la cámara
}

const FULL: [number, number, number, number] = [0, 0, W, H]

const rad = (d: number) => (d * Math.PI) / 180
const polar = (r: number, deg: number) => ({ x: CX + r * Math.cos(rad(deg)), y: CY + r * Math.sin(rad(deg)) })

function pillarAngle(area: AreaId) {
  return -90 + AREAS.findIndex((a) => a.id === area) * 60
}

const membersOf = (area: AreaId) => MEMBERS.filter((m) => m.area === area)

// Ángulos de herramientas: promedio circular de quienes la usan, luego separación mínima
const TOOL_ANGLE: Record<string, number> = (() => {
  const raw = TOOLS.map((t) => {
    let sx = 0
    let sy = 0
    for (const x of MEMBERS.filter((m) => m.tools.includes(t.id))) {
      const i = membersOf(x.area).indexOf(x)
      const a = rad(pillarAngle(x.area) + (i - 2.5) * 8.6)
      sx += Math.cos(a)
      sy += Math.sin(a)
    }
    return { id: t.id, a: (Math.atan2(sy, sx) * 180) / Math.PI }
  }).sort((p, q) => p.a - q.a)
  const gap = 360 / raw.length
  for (let pass = 0; pass < 60; pass++) {
    for (let i = 0; i < raw.length; i++) {
      const cur = raw[i]
      const nxt = raw[(i + 1) % raw.length]
      let d = nxt.a - cur.a
      if (i === raw.length - 1) d += 360
      if (d < gap * 0.92) {
        const push = (gap * 0.92 - d) / 2
        cur.a -= push
        nxt.a += push
      }
    }
  }
  return Object.fromEntries(raw.map((r) => [r.id, r.a]))
})()

function radial(): Layout {
  const nodes: Record<string, Pos> = {}
  for (const a of AREAS) {
    const pa = pillarAngle(a.id)
    nodes[`p:${a.id}`] = { ...polar(168, pa), s: 1, o: 1, label: 1 }
    membersOf(a.id).forEach((x, i) => {
      const ang = pa + (i - 2.5) * 8.6
      nodes[`s:${x.id}`] = { ...polar(252, ang), s: 1, o: 1, label: 0 }
      nodes[`a:${x.id}`] = { ...polar(330, ang), s: 1, o: 1, label: 0 }
    })
  }
  for (const t of TOOLS) nodes[`t:${t.id}`] = { ...polar(408, TOOL_ANGLE[t.id]), s: 1, o: 1, label: 0 }
  return { nodes, brain: { x: CX, y: CY, r: 92 }, vb: [115, -25, 970, 950] }
}

function pillarView(area: AreaId): Layout {
  const nodes: Record<string, Pos> = {}
  const i = AREAS.findIndex((a) => a.id === area)
  const prev = AREAS[(i + 5) % 6].id
  const next = AREAS[(i + 1) % 6].id
  const PY = 722
  for (const a of AREAS) {
    const p =
      a.id === area ? { x: CX, y: PY, s: 1.25, o: 1, label: 1 }
      : a.id === prev ? { x: 205, y: PY, s: 0.8, o: 0.45, label: 1 }
      : a.id === next ? { x: W - 205, y: PY, s: 0.8, o: 0.45, label: 1 }
      : { x: CX, y: H + 120, s: 0.5, o: 0, label: 0 }
    nodes[`p:${a.id}`] = p
    const ms = membersOf(a.id)
    ms.forEach((x, j) => {
      if (a.id === area) {
        const x0 = 250 + j * ((W - 500) / (ms.length - 1))
        nodes[`a:${x.id}`] = { x: x0, y: 370, s: 1.1, o: 1, label: 1 }
        nodes[`s:${x.id}`] = { x: x0, y: 535, s: 1.1, o: 1, label: 1 }
      } else {
        nodes[`a:${x.id}`] = { x: p.x, y: p.y, s: 0.2, o: 0, label: 0 }
        nodes[`s:${x.id}`] = { x: p.x, y: p.y, s: 0.2, o: 0, label: 0 }
      }
    })
  }
  const used = TOOLS.filter((t) => TOOL_AREAS[t.id]?.includes(area))
  const others = TOOLS.filter((t) => !TOOL_AREAS[t.id]?.includes(area))
  used.forEach((t, j) => {
    const x0 = used.length === 1 ? CX : 270 + j * ((W - 540) / (used.length - 1))
    nodes[`t:${t.id}`] = { x: x0, y: 205, s: 1.1, o: 1, label: 1 }
  })
  others.forEach((t) => {
    nodes[`t:${t.id}`] = { ...polar(700, TOOL_ANGLE[t.id]), s: 0.4, o: 0, label: 0 }
  })
  return { nodes, brain: { x: CX - 175, y: PY + 22, r: 42 }, vb: [150, 130, 900, 700] }
}

function brainView(): Layout {
  const nodes: Record<string, Pos> = {}
  for (const a of AREAS) {
    const pa = pillarAngle(a.id)
    const p = { ...polar(325, pa), s: 1, o: 1, label: 1 }
    nodes[`p:${a.id}`] = p
    for (const x of membersOf(a.id)) {
      nodes[`a:${x.id}`] = { x: p.x, y: p.y, s: 0.2, o: 0, label: 0 }
      nodes[`s:${x.id}`] = { x: p.x, y: p.y, s: 0.2, o: 0, label: 0 }
    }
  }
  for (const t of TOOLS) nodes[`t:${t.id}`] = { ...polar(620, TOOL_ANGLE[t.id]), s: 0.3, o: 0, label: 0 }
  return { nodes, brain: { x: CX, y: CY, r: 255 }, vb: [215, 65, 770, 770] }
}

export function layoutFor(view: View, area: AreaId): Layout {
  if (view === 'pillar') return pillarView(area)
  if (view === 'brain') return brainView()
  return radial()
}

// Estado inicial de la animación de entrada: todo nace del centro
export function introLayout(): Layout {
  const base = radial()
  const nodes: Record<string, Pos> = {}
  for (const id in base.nodes) nodes[id] = { x: CX, y: CY, s: 0.2, o: 0, label: 0 }
  return { nodes, brain: { x: CX, y: CY, r: 10 }, vb: FULL }
}

// Retardo por anillo para que las transiciones se escalonen desde el centro
export const RING_DELAY: Record<Kind, number> = { pillar: 0, sop: 0.08, agent: 0.16, human: 0.16, tool: 0.24 }
