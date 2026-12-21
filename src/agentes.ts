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
}

interface AgentesState {
  runs: Run[]
  lanzar: (member: string) => void
}

let seq = 0

export const useAgentes = create<AgentesState>((set, get) => {
  const patch = (id: string, f: (r: Run) => Partial<Run>) =>
    set({ runs: get().runs.map((r) => (r.id === id ? { ...r, ...f(r) } : r)) })

  return {
    runs: [],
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
