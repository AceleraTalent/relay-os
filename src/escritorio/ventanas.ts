// Ventanas en mosaico, al estilo de Hyprland: espacios de trabajo, foco, lanzador y notificaciones.
import { create } from 'zustand'

export type AppId = 'mapa' | 'terminal' | 'gasto' | 'bandeja'
// Una ventana es una app o la terminal de un agente («agente:mkt-a3»)
export type Win = AppId | `agente:${string}`
export type Ws = 1 | 2 | 3

// En qué espacio vive cada app
export const WS_DE: Record<AppId, Ws> = { mapa: 1, terminal: 1, gasto: 3, bandeja: 3 }
export const WS_NOMBRE: Record<Ws, string> = { 1: 'mapa', 2: 'agentes', 3: 'gasto' }

export interface Noti {
  id: number
  titulo: string
  texto: string
  color?: string
  accion?: { t: string; f: () => void }
}

interface Estado {
  ws: Ws
  apps: Record<Ws, AppId[]>
  cerrados: string[] // terminales de agentes cerradas a mano
  foco: Win | null
  lanzador: boolean
  notis: Noti[]
  irA: (ws: Ws) => void
  abrir: (id: AppId) => void
  cerrar: (w: Win) => void
  enfocar: (w: Win) => void
  verAgente: (id: string) => void
  setLanzador: (v: boolean) => void
  notificar: (n: Omit<Noti, 'id'>) => void
  quitarNoti: (id: number) => void
}

let nId = 0

export const useVentanas = create<Estado>((set, get) => ({
  ws: 1,
  apps: { 1: ['mapa', 'terminal'], 2: [], 3: ['gasto', 'bandeja'] },
  cerrados: [],
  foco: 'terminal',
  lanzador: false,
  notis: [],
  irA: (ws) => set({ ws }),
  abrir: (id) => {
    const ws = WS_DE[id]
    const apps = get().apps
    set({ ws, foco: id, apps: apps[ws].includes(id) ? apps : { ...apps, [ws]: [...apps[ws], id] } })
  },
  cerrar: (w) => {
    if (w.startsWith('agente:')) return set({ cerrados: [...get().cerrados, w.slice(7)] })
    const apps = get().apps
    const ws = WS_DE[w as AppId]
    set({ apps: { ...apps, [ws]: apps[ws].filter((x) => x !== w) }, foco: get().foco === w ? null : get().foco })
  },
  enfocar: (foco) => get().foco !== foco && set({ foco }),
  // Muestra la terminal de un agente en el espacio 2 (aunque se haya cerrado)
  verAgente: (id) => set({ ws: 2, foco: `agente:${id}`, cerrados: get().cerrados.filter((x) => x !== id) }),
  setLanzador: (lanzador) => set({ lanzador }),
  notificar: (n) => {
    const id = ++nId
    set({ notis: [{ ...n, id }, ...get().notis].slice(0, 4) })
    setTimeout(() => get().quitarNoti(id), 9000)
  },
  quitarNoti: (id) => set({ notis: get().notis.filter((n) => n.id !== id) }),
}))

export interface Caja {
  x: number
  y: number
  w: number
  h: number
}

// Reparte el espacio como Hyprland («dwindle»): la primera ventana toma la mitad por el lado largo,
// el resto se reparte en la otra mitad. Con más de 3 ventanas, una cuadrícula pareja.
export function mosaico(n: number, c: Caja, gap: number): Caja[] {
  if (n <= 0) return []
  if (n > 3) {
    const cols = Math.min(n, Math.max(2, Math.round(Math.sqrt(n * (c.w / c.h) * 0.75))))
    const filas = Math.ceil(n / cols)
    const h = (c.h - gap * (filas - 1)) / filas
    return Array.from({ length: n }, (_, i) => {
      const f = Math.floor(i / cols)
      const enFila = f === filas - 1 ? n - cols * (filas - 1) : cols
      const w = (c.w - gap * (enFila - 1)) / enFila
      return { x: c.x + (i % cols) * (w + gap), y: c.y + f * (h + gap), w, h }
    })
  }
  if (n === 1) return [c]
  const ancho = c.w >= c.h
  const a = ancho ? { ...c, w: (c.w - gap) / 2 } : { ...c, h: (c.h - gap) / 2 }
  const b = ancho ? { ...c, x: c.x + a.w + gap, w: c.w - a.w - gap } : { ...c, y: c.y + a.h + gap, h: c.h - a.h - gap }
  return [a, ...mosaico(n - 1, b, gap)]
}
