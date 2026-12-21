// Ventanas del escritorio: cuáles están abiertas, dónde y cuál va encima.
import { create } from 'zustand'

export type AppId = 'mapa' | 'agentes' | 'terminal' | 'gasto' | 'bandeja'

export interface Ventana {
  id: AppId
  x: number
  y: number
  w: number
  h: number
  z: number
  min: boolean
  max: boolean
}

// Tamaño y lugar con que abre cada app, en proporción de la pantalla
const INICIO: Record<AppId, [number, number, number, number]> = {
  mapa: [0.085, 0.075, 0.58, 0.7],
  agentes: [0.1, 0.1, 0.74, 0.69],
  terminal: [0.5, 0.3, 0.38, 0.46],
  gasto: [0.42, 0.09, 0.32, 0.7],
  bandeja: [0.36, 0.12, 0.32, 0.67],
}

interface Estado {
  ventanas: Ventana[]
  z: number
  espacial: boolean
  abrir: (id: AppId) => void
  cerrar: (id: AppId) => void
  enfocar: (id: AppId) => void
  mover: (id: AppId, x: number, y: number) => void
  tamano: (id: AppId, w: number, h: number) => void
  minimizar: (id: AppId) => void
  maximizar: (id: AppId) => void
  setEspacial: (v: boolean) => void
}

function nueva(id: AppId, z: number): Ventana {
  const [fx, fy, fw, fh] = INICIO[id]
  const W = window.innerWidth
  const H = window.innerHeight
  const w = Math.max(420, Math.round(W * fw))
  const y = Math.round(Math.max(36, H * fy))
  // Nunca baja hasta la barra de Forth ni el dock
  const h = Math.max(300, Math.min(Math.round(H * fh), H - 185 - y))
  return { id, x: Math.round(Math.max(110, Math.min(W * fx, W - w - 200))), y, w, h, z, min: false, max: false }
}

export const useVentanas = create<Estado>((set, get) => ({
  ventanas: [],
  z: 10,
  espacial: false,
  abrir: (id) => {
    const { ventanas, z } = get()
    const v = ventanas.find((x) => x.id === id)
    if (v) return set({ ventanas: ventanas.map((x) => (x.id === id ? { ...x, min: false, z: z + 1 } : x)), z: z + 1, espacial: false })
    set({ ventanas: [...ventanas, nueva(id, z + 1)], z: z + 1, espacial: false })
  },
  cerrar: (id) => set({ ventanas: get().ventanas.filter((x) => x.id !== id) }),
  enfocar: (id) => {
    const { ventanas, z } = get()
    if (ventanas.find((x) => x.id === id)?.z === z) return
    set({ ventanas: ventanas.map((x) => (x.id === id ? { ...x, z: z + 1 } : x)), z: z + 1 })
  },
  mover: (id, x, y) => set({ ventanas: get().ventanas.map((v) => (v.id === id ? { ...v, x, y } : v)) }),
  tamano: (id, w, h) => set({ ventanas: get().ventanas.map((v) => (v.id === id ? { ...v, w, h } : v)) }),
  minimizar: (id) => set({ ventanas: get().ventanas.map((v) => (v.id === id ? { ...v, min: true } : v)) }),
  maximizar: (id) => set({ ventanas: get().ventanas.map((v) => (v.id === id ? { ...v, max: !v.max } : v)) }),
  setEspacial: (espacial) => set({ espacial }),
}))

// La ventana de arriba (la que tiene el foco)
export const arriba = (vs: Ventana[]) => vs.filter((v) => !v.min).sort((a, b) => b.z - a.z)[0]?.id
