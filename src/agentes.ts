// Ejecuciones reales de agentes: se lanzan contra /api/agente/<id> y se leen en streaming.
import { create } from 'zustand'

export interface Run {
  id: string
  member: string
  text: string
  status: 'corriendo' | 'listo' | 'error'
  at: number
  costo: number
  tokens: number
  ms: number
  modelo: string
  ejemplo?: boolean
}

interface AgentesState {
  runs: Run[]
  cargar: () => Promise<void>
  lanzar: (member: string) => void
}

let seq = 0

export const useAgentes = create<AgentesState>((set, get) => {
  const patch = (id: string, f: (r: Run) => Partial<Run>) =>
    set({ runs: get().runs.map((r) => (r.id === id ? { ...r, ...f(r) } : r)) })

  return {
    runs: [],
    // Historial guardado en el servidor (incluye una semana de ejemplo)
    cargar: async () => {
      const r = await fetch('/api/ejecuciones')
      if (r.ok) set({ runs: [...get().runs.filter((x) => x.status === 'corriendo'), ...(await r.json())] })
    },
    lanzar: async (member) => {
      // Un agente no corre dos veces a la vez
      if (get().runs.some((r) => r.member === member && r.status === 'corriendo')) return
      const id = `${Date.now()}-${seq++}`
      set({ runs: [{ id, member, text: '', status: 'corriendo', at: Date.now(), costo: 0, tokens: 0, ms: 0, modelo: '' }, ...get().runs] })
      try {
        const res = await fetch(`/api/agente/${member}`, { method: 'POST' })
        if (!res.ok || !res.body) throw new Error(await res.text())
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        let resto = ''
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          resto += value
          const lineas = resto.split('\n')
          resto = lineas.pop()!
          for (const l of lineas) {
            if (!l) continue
            const ev = JSON.parse(l)
            if (ev.t === 'texto') patch(id, (r) => ({ text: r.text + ev.d }))
            else if (ev.t === 'fin') patch(id, () => ({ status: ev.ok ? 'listo' : 'error', costo: ev.costo, tokens: ev.tokens, ms: ev.ms, modelo: ev.modelo }))
            else if (ev.t === 'error') patch(id, () => ({ status: 'error', text: ev.d }))
          }
        }
        patch(id, (r) => (r.status === 'corriendo' ? { status: 'error', text: r.text || 'La ejecución se cortó.' } : {}))
      } catch (e) {
        patch(id, () => ({ status: 'error', text: String((e as Error).message || e) }))
      }
    },
  }
})

export const lastRunOf = (runs: Run[], member: string) => runs.find((r) => r.member === member)

// ——— Gasto
const DIA = 86400e3
export const inicioDeHoy = () => new Date(new Date().setHours(0, 0, 0, 0)).getTime()

export function gasto(runs: Run[]) {
  const hoy0 = inicioDeHoy()
  const hechas = runs.filter((r) => r.status === 'listo')
  const hoy = hechas.filter((r) => r.at >= hoy0)
  const semana = hechas.filter((r) => r.at >= hoy0 - 6 * DIA)
  const sum = (l: Run[]) => l.reduce((s, r) => s + r.costo, 0)
  const dias = Array.from({ length: 7 }, (_, i) => {
    const d0 = hoy0 - (6 - i) * DIA
    return { d0, costo: sum(semana.filter((r) => r.at >= d0 && r.at < d0 + DIA)) }
  })
  return {
    hoy: sum(hoy),
    tokensHoy: hoy.reduce((s, r) => s + r.tokens, 0),
    semana: sum(semana),
    ejecucionesSemana: semana.length,
    mes: (sum(semana) / 7) * 30,
    dias,
    semanaRuns: semana,
  }
}

export const usd = (v: number) =>
  'US$' + v.toLocaleString('es-CO', { minimumFractionDigits: v && v < 0.1 ? 4 : 2, maximumFractionDigits: v && v < 0.1 ? 4 : 2 })

export const ktok = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} k` : `${n}`)
