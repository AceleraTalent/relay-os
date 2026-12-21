// Pone a trabajar a los agentes de verdad: cada ejecución es un `claude -p` con el SOP del agente
// y sus notas del cerebro como contexto. Usa el plan de Claude de quien lo corre: sin API key.
import { spawn } from 'node:child_process'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { AREA_BY_ID, MEMBER_BY_ID, TOOL_BY_ID } from '../src/data/org'
import { NOTE_BY_ID } from '../src/data/brain'

const MODELO = process.env.RELAY_MODELO || 'haiku'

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

function ejecutar(id: string, enviar: Envio, alTerminar: () => void) {
  const x = MEMBER_BY_ID[id]
  const hijo = spawn(
    'claude',
    [
      '-p', `Ejecuta tu tarea de hoy: ${x.sop.name}.`,
      '--model', MODELO,
      '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
      '--system-prompt', instrucciones(id),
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

// POST /api/agente/<id> → respuesta en NDJSON: {t:'texto'} mientras escribe, {t:'fin'} con costo y tokens
function manejar(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const m = req.url?.match(/^\/([\w-]+)/)
  const id = m?.[1]
  if (req.method !== 'POST' || !id || !MEMBER_BY_ID[id]) return next()
  if (MEMBER_BY_ID[id].kind !== 'agent') {
    res.statusCode = 400
    return res.end('Las personas no se ejecutan: solo los agentes.')
  }
  res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-cache' })
  const enviar: Envio = (o) => res.write(JSON.stringify(o) + '\n')
  const hijo = ejecutar(id, enviar, () => res.end())
  res.on('close', () => hijo.kill())
}

export function agentes(): Plugin {
  return {
    name: 'relay-agentes',
    configureServer(server) {
      server.middlewares.use('/api/agente', manejar)
    },
  }
}
