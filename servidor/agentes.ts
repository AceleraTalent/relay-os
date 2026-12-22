// Pone a trabajar a los agentes de verdad: cada ejecución es un `claude -p` con el SOP del agente
// y sus notas del cerebro como contexto. Usa el plan de Claude de quien lo corre: sin API key.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { AREAS, AREA_BY_ID, MEMBERS, MEMBER_BY_ID, TOOL_BY_ID } from '../src/data/org.ts'
import { NOTE_BY_ID } from '../src/data/brain.ts'

const MODELO = process.env.RELAY_MODELO || 'haiku'

// Dónde vive cada cosa. En desarrollo: datos/ y servidor/ejemplo.json del proyecto.
// La app de escritorio lo cambia con configurar() (datos en la carpeta de la app).
// Historial: las ejecuciones reales van a datos/ejecuciones.json (fuera de git);
// servidor/ejemplo.json trae una semana de ejecuciones para que la demo abra llena.
const cfg = {
  datos: process.env.RELAY_DATOS || join(process.cwd(), 'datos'),
  ejemplo: join(process.cwd(), 'servidor', 'ejemplo.json'),
  claude: 'claude',
}
export const configurar = (c: Partial<typeof cfg>) => Object.assign(cfg, c)
const HISTORIAL = () => join(cfg.datos, 'ejecuciones.json')
const DECISIONES = () => join(cfg.datos, 'decisiones.json')

const leer = (f: string, vacio: unknown = []) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : vacio)

function guardar(run: Record<string, unknown>) {
  mkdirSync(cfg.datos, { recursive: true })
  writeFileSync(HISTORIAL(), JSON.stringify([run, ...leer(HISTORIAL())], null, 1))
}

function instrucciones(id: string) {
  const x = MEMBER_BY_ID[id]
  const area = AREA_BY_ID[x.area]
  const notas = x.kb.map((k) => `[${k}] ${NOTE_BY_ID[k].title}: ${NOTE_BY_ID[k].summary}`).join('\n')
  return `Eres «${x.name}», un agente de IA del área de ${area.name} de Forth, una empresa colombiana de software B2B.
Tu rol: ${x.role}
Tu tarea (SOP): ${x.sop.name}
Pasos del SOP:
${x.sop.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}
Herramientas conectadas: ${x.tools.map((t) => TOOL_BY_ID[t].name).join(', ')}.
Rol humano: ${x.sop.human}

Notas del cerebro de la empresa (tus fuentes):
${notas}

Reglas:
- Esto es una demostración: no tienes acceso real a las herramientas. Trabaja con datos de hoy realistas y coherentes con las notas, sin decir que son simulados.
- Nunca envías dinero, prometes descuentos ni borras datos: eso lo aprueba una persona.
- Responde en español, en máximo 90 palabras, exactamente con este formato:
**Resultado:** una frase con el hallazgo principal y una cifra.
- tres viñetas cortas con lo que hiciste, citando la nota entre corchetes, por ejemplo [${x.kb[0]}]
**Siguiente paso:** una frase. Si necesita a una persona, empieza con «Necesito aprobación:».`
}

type Envio = (o: Record<string, unknown>) => void

// Corre `claude -p` con un prompt y unas instrucciones, y transmite lo que escribe
function ejecutar(prompt: string, sistema: string, enviar: Envio, alTerminar: () => void) {
  const hijo = spawn(
    cfg.claude,
    [
      '-p', prompt,
      '--model', MODELO,
      '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
      '--system-prompt', sistema,
      // Sin herramientas ni configuración del usuario: arranca en ~2 s y gasta poco
      '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--setting-sources', '',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  )
  let resto = ''
  let error = ''
  hijo.stdout.on('data', (b: Buffer) => {
    resto += b.toString()
    const lineas = resto.split('\n')
    resto = lineas.pop()!
    for (const l of lineas) {
      if (!l.trim()) continue
      const ev = JSON.parse(l)
      if (ev.type === 'stream_event' && ev.event?.delta?.type === 'text_delta') enviar({ t: 'texto', d: ev.event.delta.text })
      else if (ev.type === 'result') {
        const u = ev.usage ?? {}
        enviar({
          t: 'fin',
          ok: !ev.is_error,
          costo: ev.total_cost_usd ?? 0,
          tokens: (u.input_tokens ?? 0) + (u.output_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
          ms: ev.duration_ms ?? 0,
          modelo: Object.keys(ev.modelUsage ?? {})[0] ?? MODELO,
        })
      }
    }
  })
  hijo.stderr.on('data', (b: Buffer) => (error += b.toString()))
  hijo.on('error', () => enviar({ t: 'error', d: 'No encontré el comando claude. Instala Claude Code e inicia sesión.' }))
  hijo.on('close', (code) => {
    if (code && code !== 0) enviar({ t: 'error', d: error.trim().slice(-300) || `claude terminó con código ${code}` })
    alTerminar()
  })
  return hijo
}

// Sin Claude Code en el computador (por ejemplo, alguien que solo quiere ver el escritorio):
// se repite una respuesta del ejemplo, escribiéndose como si el agente trabajara.
function escribir(texto: string, enviar: Envio, fin: Record<string, unknown>, alTerminar: () => void) {
  let i = 0
  let vivo = true
  const paso = () => {
    if (!vivo) return
    if (i >= texto.length) {
      enviar({ t: 'fin', ok: true, ...fin })
      return alTerminar()
    }
    const n = 2 + Math.floor(Math.random() * 5)
    enviar({ t: 'texto', d: texto.slice(i, i + n) })
    i += n
    setTimeout(paso, 16 + Math.random() * 30)
  }
  setTimeout(paso, 700 + Math.random() * 900)
  return { kill: () => (vivo = false) }
}

function repetirAgente(id: string, enviar: Envio, alTerminar: () => void) {
  const propios = leer(cfg.ejemplo).filter((r: { member: string }) => r.member === id)
  const r = propios[Math.floor(Math.random() * propios.length)] ?? { text: `**Resultado:** ${MEMBER_BY_ID[id].sop.name} al día.`, costo: 0.0005, tokens: 2100 }
  return escribir(r.text, enviar, { costo: r.costo, tokens: r.tokens, ms: Math.round(r.text.length * 28 + 1200), modelo: 'demo' }, alTerminar)
}

// GET /api/estado y el modo demo preguntan lo mismo: ¿está Claude Code instalado?
let version: Promise<string | null> | null = null
const versionClaude = () =>
  (version ??= new Promise((ok) => {
    const h = spawn(cfg.claude, ['--version'])
    let out = ''
    h.stdout.on('data', (b: Buffer) => (out += b))
    h.on('error', () => ok(null))
    h.on('close', (c) => ok(c === 0 ? out.trim().split(' ')[0] : null))
  }))

// POST /api/agente/<id> → respuesta en NDJSON: {t:'texto'} mientras escribe, {t:'fin'} con costo y tokens
function correrAgente(id: string, res: ServerResponse) {
  if (MEMBER_BY_ID[id].kind !== 'agent') {
    res.statusCode = 400
    return res.end('Las personas no se ejecutan: solo los agentes.')
  }
  res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache' })
  const run = { id: `${Date.now()}`, member: id, text: '', status: 'corriendo', at: Date.now(), costo: 0, tokens: 0, ms: 0, modelo: '' }
  const enviar: Envio = (o) => {
    if (o.t === 'texto') run.text += o.d
    if (o.t === 'fin') {
      Object.assign(run, { status: o.ok ? 'listo' : 'error', costo: o.costo, tokens: o.tokens, ms: o.ms, modelo: o.modelo })
      o.id = run.id
      if (o.ok) guardar(run)
    }
    res.write(JSON.stringify(o) + '\n')
  }
  versionClaude().then((v) => {
    const hijo = v ? ejecutar(`Ejecuta tu tarea de hoy: ${MEMBER_BY_ID[id].sop.name}.`, instrucciones(id), enviar, () => res.end()) : repetirAgente(id, enviar, () => res.end())
    res.on('close', () => hijo.kill())
  })
}

// Historial real + la semana de ejemplo, lo más reciente primero
function historial() {
  const ahora = Date.now()
  const dec = leer(DECISIONES(), {}) as Record<string, string>
  // En el ejemplo, lo de días anteriores ya se revisó; lo de hoy queda esperando
  const ejemplo = leer(cfg.ejemplo).map(({ hace, ...r }: { hace: number }) => ({ ...r, at: ahora - hace, ejemplo: true, decision: hace > 864e5 ? 'aprobado' : undefined }))
  return [...leer(HISTORIAL()), ...ejemplo].map((r) => (dec[r.id] ? { ...r, decision: dec[r.id] } : r)) as { member: string; text: string; at: number; costo: number }[]
}

// GET /api/ejecuciones
function ejecuciones(res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(historial()))
}

// POST /api/preguntar {q} → Forth, el asistente del escritorio, responde con lo que saben los agentes
function preguntar(req: IncomingMessage, res: ServerResponse) {
  let body = ''
  req.on('data', (c) => (body += c))
  req.on('end', () => {
    const q = String(JSON.parse(body || '{}').q || '').slice(0, 500)
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache' })
    const equipo = AREAS.map((a) => `${a.name}: ${MEMBERS.filter((m) => m.area === a.id && m.kind === 'agent').map((m) => `${m.name} (${m.id})`).join(', ')}`).join('\n')
    const hoy = new Date().setHours(0, 0, 0, 0)
    const recientes = historial()
      .filter((r) => r.at >= hoy - 864e5)
      .slice(0, 14)
      .map((r) => `- ${MEMBER_BY_ID[r.member]?.name}: ${(r.text.match(/\*\*Resultado:\*\*([^\n]+)/)?.[1] ?? r.text.slice(0, 140)).trim()}`)
      .join('\n')
    const semana: Record<string, number> = {}
    for (const r of historial()) if (r.at >= hoy - 6 * 864e5) semana[r.member] = (semana[r.member] ?? 0) + (r.costo ?? 0)
    const gasto = Object.entries(semana)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([id, c]) => `${MEMBER_BY_ID[id]?.name}: US$${c.toFixed(4)}`)
      .join(', ')
    const sistema = `Eres Forth, el sistema operativo de agentes de IA de Forth, una empresa colombiana de software B2B. Hablas con la persona que dirige la empresa, desde su escritorio.
Equipo de agentes por área:
${equipo}

Lo que hicieron los agentes hoy y ayer:
${recientes || '- Todavía nada.'}

Gasto de los últimos 7 días por agente (costo equivalente en la API; con el plan de Claude no se paga por ejecución): ${gasto || 'sin datos'}.

Reglas: responde en español, en máximo 45 palabras, en texto plano sin markdown ni viñetas, cálido y directo. Usa los datos de arriba y nombra a los agentes. Si piden ejecutar algo, di qué agente lo haría. Esto es una demostración: no tienes acceso real a las herramientas, pero no lo digas; trabaja con lo que sabes.`
    const enviar: Envio = (o) => res.write(JSON.stringify(o) + '\n')
    versionClaude().then((v) => {
      if (v) {
        const hijo = ejecutar(q, sistema, enviar, () => res.end())
        return res.on('close', () => hijo.kill())
      }
      // Modo demo: un resumen armado con los datos, sin Claude
      const top = Object.entries(semana).sort((a, b) => b[1] - a[1])[0]
      const ultimo = historial()[0]
      const frase = ultimo?.text.match(/\*\*Resultado:\*\*([^\n]+)/)?.[1]?.trim()
      const texto = `Hoy van ${historial().filter((r) => r.at >= hoy).length} ejecuciones entre los 30 agentes.${frase ? ` Lo último: ${MEMBER_BY_ID[ultimo.member]?.name} — ${frase}` : ''}${top ? ` Esta semana el que más gasta es ${MEMBER_BY_ID[top[0]]?.name}, con US$${top[1].toFixed(4)}.` : ''}`
      const h = escribir(texto, enviar, { costo: 0, tokens: 0, ms: 0, modelo: 'demo' }, () => res.end())
      res.on('close', () => h.kill())
    })
  })
}

// POST /api/decision {id, decision: 'aprobado' | 'rechazado'}
function decidir(req: IncomingMessage, res: ServerResponse) {
  let body = ''
  req.on('data', (c) => (body += c))
  req.on('end', () => {
    const { id, decision } = JSON.parse(body || '{}')
    if (!id || !['aprobado', 'rechazado'].includes(decision)) {
      res.statusCode = 400
      return res.end('Falta id o decisión')
    }
    mkdirSync(cfg.datos, { recursive: true })
    writeFileSync(DECISIONES(), JSON.stringify({ ...leer(DECISIONES(), {}), [id]: decision }, null, 1))
    res.end('ok')
  })
}

// GET /api/estado → si Claude Code está disponible en este computador y qué versión
function estado(res: ServerResponse) {
  versionClaude().then((v) => {
    if (!v) version = null // reintenta la próxima vez
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ claude: v, modelo: MODELO }))
  })
}

// Un solo manejador para todo /api: lo usan Vite (desarrollo) y la app de escritorio
export function api(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = (req.url || '').split('?')[0]
  const m = url.match(/^\/api\/agente\/([\w-]+)$/)
  if (m && req.method === 'POST' && MEMBER_BY_ID[m[1]]) return correrAgente(m[1], res)
  if (url === '/api/ejecuciones') return ejecuciones(res)
  if (url === '/api/decision' && req.method === 'POST') return decidir(req, res)
  if (url === '/api/estado') return estado(res)
  if (url === '/api/preguntar' && req.method === 'POST') return preguntar(req, res)
  next()
}

export function agentes(): Plugin {
  return {
    name: 'relay-agentes',
    configureServer(server) {
      server.middlewares.use(api)
    },
  }
}
