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
  decision?: 'aprobado' | 'rechazado'
}

// La rutina diaria: un agente por área, todos a la vez
export const RUTINA = ['mkt-a3', 'lds-a3', 'cnt-a1', 'fin-a3', 'est-a1', 'ops-a4']

export interface Dia {
  t0: number
  ids: string[]
}

interface AgentesState {
  runs: Run[]
  dia: Dia | null
  lanzarDia: () => void
  cerrarDia: () => void
  decidir: (id: string, decision: 'aprobado' | 'rechazado') => void
  cargar: () => Promise<void>
  lanzar: (member: string) => void
}

let seq = 0

export const useAgentes = create<AgentesState>((set, get) => {
  const patch = (id: string, f: (r: Run) => Partial<Run>) =>
    set({ runs: get().runs.map((r) => (r.id === id ? { ...r, ...f(r) } : r)) })

  return {
    runs: [],
    dia: null,
    lanzarDia: () => {
      set({ dia: { t0: Date.now(), ids: RUTINA } })
      // Escalonados un poco para que se vea cómo se encienden uno a uno
      RUTINA.forEach((id, i) => setTimeout(() => get().lanzar(id), i * 250))
    },
    cerrarDia: () => set({ dia: null }),
    decidir: (id, decision) => {
      set({ runs: get().runs.map((r) => (r.id === id ? { ...r, decision } : r)) })
      fetch('/api/decision', { method: 'POST', body: JSON.stringify({ id, decision }) })
    },
    // Historial guardado en el servidor (incluye una semana de ejemplo)
    cargar: async () => {
      const r = await fetch('/api/ejecuciones')
      if (r.ok) set({ runs: [...get().runs.filter((x) => x.status === 'corriendo'), ...(await r.json())] })
    },
    lanzar: async (member) => {
      // Un agente no corre dos veces a la vez
      if (get().runs.some((r) => r.member === member && r.status === 'corriendo')) return
      let id = `${Date.now()}-${seq++}`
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
            else if (ev.t === 'fin') {
              // El servidor devuelve el id con que la guardó, para poder aprobarla después
              const guardada = ev.id ?? id
              patch(id, () => ({ id: guardada, status: ev.ok ? 'listo' : 'error', costo: ev.costo, tokens: ev.tokens, ms: ev.ms, modelo: ev.modelo }))
              id = guardada
            } else if (ev.t === 'error') patch(id, () => ({ status: 'error', text: ev.d }))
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

export const pideAprobacion = (r: Run) => r.status === 'listo' && /necesito aprobaci[oó]n/i.test(r.text)
export const pendientes = (runs: Run[]) => runs.filter((r) => pideAprobacion(r) && !r.decision)

// La frase en la que el agente pide aprobación
export const loQuePide = (r: Run) =>
  (r.text.match(/necesito aprobaci[oó]n:?\s*([^\n]+)/i)?.[1] ?? '').replace(/\*\*/g, '').replace(/\s*\[[a-z]+-\d+\]/g, '').trim()

// Estado del día lanzado: cuántos van, cuánto costó y cuántos piden aprobación
export function resumenDia(runs: Run[], dia: Dia) {
  const mios = dia.ids.map((id) => runs.find((r) => r.member === id && r.at >= dia.t0 - 1000)).filter(Boolean) as Run[]
  const listos = mios.filter((r) => r.status !== 'corriendo')
  return {
    total: dia.ids.length,
    listos: listos.length,
    terminado: listos.length === dia.ids.length,
    costo: listos.reduce((s, r) => s + r.costo, 0),
    segundos: listos.length ? (Math.max(...listos.map((r) => r.at + r.ms)) - dia.t0) / 1000 : 0,
    aprobaciones: listos.filter(pideAprobacion).length,
  }
}
