import { create } from 'zustand'
import type { AreaId } from './data/org'
import { AREAS } from './data/org'
import { answer } from './data/brain'

export type View = 'radial' | 'pillar' | 'brain'
export type Seccion = 'mapa' | 'agentes'
export type Kind = 'pillar' | 'sop' | 'agent' | 'human' | 'tool'

export type Sel =
  | { kind: 'brain' }
  | { kind: 'note'; id: string }
  | { kind: 'pillar'; id: AreaId }
  | { kind: 'sop'; id: string }
  | { kind: 'member'; id: string }
  | { kind: 'tool'; id: string }
  | { kind: 'gasto' }
  | { kind: 'aprobaciones' }
  | null

export interface Ask {
  q: string
  a: string
  cites: string[]
  at: number
}

interface State {
  seccion: Seccion
  setSeccion: (s: Seccion) => void
  view: View
  pillar: AreaId
  sel: Sel
  hovered: string | null
  hoverNote: string | null
  ask: Ask | null
  hidden: Record<Kind, boolean>
  railOpen: boolean
  setHovered: (id: string | null) => void
  setHoverNote: (id: string | null) => void
  select: (s: Sel) => void
  openPillar: (id: AreaId) => void
  stepPillar: (d: 1 | -1) => void
  openBrain: () => void
  home: () => void
  askBrain: (q: string) => void
  clearAsk: () => void
  toggleKind: (k: Kind) => void
  setRail: (v: boolean) => void
}

export const useStore = create<State>((set, get) => ({
  seccion: 'mapa',
  setSeccion: (seccion) => set({ seccion }),
  view: 'radial',
  pillar: 'mkt',
  sel: null,
  hovered: null,
  hoverNote: null,
  ask: null,
  hidden: { pillar: false, sop: false, agent: false, human: false, tool: false },
  railOpen: false,
  setHovered: (id) => set({ hovered: id }),
  setHoverNote: (id) => set({ hoverNote: id }),
  select: (sel) => {
    // Seleccionar algo del área muestra su vista; una nota abre el cerebro
    if (sel?.kind === 'note' && get().view !== 'brain') set({ view: 'brain' })
    set({ sel })
  },
  // En celular la ficha taparía el mapa del área: primero se muestra el mapa
  openPillar: (id) => set({ seccion: 'mapa', view: 'pillar', pillar: id, sel: window.innerWidth < 900 ? null : { kind: 'pillar', id }, hovered: null }),
  stepPillar: (d) => {
    const i = AREAS.findIndex((a) => a.id === get().pillar)
    const next = AREAS[(i + d + AREAS.length) % AREAS.length].id
    set({ pillar: next, sel: window.innerWidth < 900 ? null : { kind: 'pillar', id: next }, hovered: null })
  },
  openBrain: () => set({ seccion: 'mapa', view: 'brain', sel: { kind: 'brain' }, hovered: null }),
  home: () => set({ seccion: 'mapa', view: 'radial', sel: null, hovered: null }),
  askBrain: (q) => {
    const r = answer(q)
    set({ ask: { q, a: r.a, cites: r.cites, at: performance.now() } })
  },
  clearAsk: () => set({ ask: null }),
  toggleKind: (k) => set({ hidden: { ...get().hidden, [k]: !get().hidden[k] } }),
  setRail: (v) => set({ railOpen: v }),
}))
