// Versión de demostración que se abre con doble clic (un solo HTML, sin servidor):
// responde /api/* dentro del navegador. Los agentes repiten respuestas de la semana de ejemplo,
// escribiéndose como si trabajaran; lo que pasa se guarda en el navegador (localStorage).
import ejemplo from '../servidor/ejemplo.json'
import { MEMBERS, MEMBER_BY_ID } from './data/org'

type Ej = { id: string; member: string; text: string; costo: number; tokens: number; ms: number; modelo: string; hace: number }
type Run = Omit<Ej, 'hace'> & { status: string; at: number; ejemplo?: boolean; decision?: string }

const K_RUNS = 'forth-demo-ejecuciones'
const K_DEC = 'forth-demo-decisiones'
const leer = <T,>(k: string, v: T): T => {
  try {
    return JSON.parse(localStorage.getItem(k) || '') as T
  } catch {
    return v
  }
}
const guardar = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
}

function historial(): Run[] {
  const ahora = Date.now()
  const dec = leer<Record<string, string>>(K_DEC, {})
  const ej = (ejemplo as Ej[]).map(({ hace, ...r }) => ({ ...r, status: 'listo', at: ahora - hace, ejemplo: true, decision: hace > 864e5 ? 'aprobado' : undefined }))
  return [...leer<Run[]>(K_RUNS, []), ...ej].map((r) => (dec[r.id] ? { ...r, decision: dec[r.id] } : r))
}

const json = (v: unknown) => new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json' } })

// Escribe el texto de a pocas letras, como un agente trabajando, en NDJSON
function escribir(texto: string, fin: Record<string, unknown>, alTerminar?: (o: Record<string, unknown>) => void) {
  const enc = new TextEncoder()
  let vivo = true
  return new Response(
    new ReadableStream({
      start(c) {
        let i = 0
        const paso = () => {
          if (!vivo) return
          if (i >= texto.length) {
            const o = { t: 'fin', ok: true, ...fin }
            alTerminar?.(o)
            c.enqueue(enc.encode(JSON.stringify(o) + '\n'))
            return c.close()
          }
          const n = 4 + Math.floor(Math.random() * 7)
          c.enqueue(enc.encode(JSON.stringify({ t: 'texto', d: texto.slice(i, i + n) }) + '\n'))
          i += n
          setTimeout(paso, 12 + Math.random() * 22)
        }
        setTimeout(paso, 500 + Math.random() * 700)
      },
      cancel() {
        vivo = false
      },
    }),
    { headers: { 'Content-Type': 'application/x-ndjson' } },
  )
}

function agente(id: string) {
  const propios = (ejemplo as Ej[]).filter((r) => r.member === id)
  const r = propios[Math.floor(Math.random() * propios.length)]
  const run: Run = { id: `${Date.now()}-${id}`, member: id, text: r.text, status: 'listo', at: Date.now(), costo: r.costo, tokens: r.tokens, ms: Math.round(r.text.length * 4 + 900), modelo: r.modelo || 'haiku' }
  return escribir(r.text, { id: run.id, costo: run.costo, tokens: run.tokens, ms: run.ms, modelo: run.modelo }, () => guardar(K_RUNS, [run, ...leer<Run[]>(K_RUNS, [])].slice(0, 200)))
}

function preguntar() {
  const h = historial()
  const hoy = new Date().setHours(0, 0, 0, 0)
  const semana: Record<string, number> = {}
  for (const r of h) if (r.at >= hoy - 6 * 864e5) semana[r.member] = (semana[r.member] ?? 0) + r.costo
  const top = Object.entries(semana).sort((a, b) => b[1] - a[1])[0]
  const ultimo = h.sort((a, b) => b.at - a.at)[0]
  const frase = ultimo?.text.match(/\*\*Resultado:\*\*([^\n]+)/)?.[1]?.trim()
  const n = h.filter((r) => r.at >= hoy).length
  const texto = `Hoy van ${n} ejecuciones entre los ${MEMBERS.filter((m) => m.kind === 'agent').length} agentes.${frase ? ` Lo último: ${MEMBER_BY_ID[ultimo.member]?.name} — ${frase}` : ''}${top ? ` Esta semana el que más gasta es ${MEMBER_BY_ID[top[0]]?.name}, con US$${top[1].toFixed(4)}.` : ''}`
  return escribir(texto, { costo: 0, tokens: 0, ms: 0, modelo: 'demo' })
}

export function instalarDemo() {
  const original = window.fetch.bind(window)
  window.fetch = async (entrada, init) => {
    const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.pathname : entrada.url
    if (!url.startsWith('/api/')) return original(entrada, init)
    const m = url.match(/^\/api\/agente\/([\w-]+)$/)
    if (m && MEMBER_BY_ID[m[1]]) return agente(m[1])
    if (url === '/api/ejecuciones') return json(historial())
    if (url === '/api/estado') return json({ claude: null, modelo: 'demo', demo: true })
    if (url === '/api/preguntar') return preguntar()
    if (url === '/api/decision') {
      const { id, decision } = JSON.parse(String(init?.body || '{}'))
      guardar(K_DEC, { ...leer(K_DEC, {}), [id]: decision })
      return new Response('ok')
    }
    return new Response('No existe', { status: 404 })
  }
}
