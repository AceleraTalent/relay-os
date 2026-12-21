// Forth, el asistente del escritorio: entiende órdenes y, si no es una orden, le pregunta a Claude.
import { MEMBERS } from '../data/org'
import { useAgentes } from '../agentes'
import { useStore } from '../store'
import { useVentanas } from './ventanas'
import type { AppId } from './ventanas'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const APPS: [RegExp, AppId, string][] = [
  [/terminal|consola/, 'terminal', 'Abriendo la terminal.'],
  [/bandeja|aprobaci|pendiente|decision/, 'bandeja', 'Abriendo la bandeja de aprobación.'],
  [/gasto|costo|cuanto (llevo|va|cuesta)/, 'gasto', 'Abriendo el gasto de los agentes.'],
  [/agentes|escritorio/, 'agentes', 'Abriendo los agentes.'],
  [/mapa|organigrama|equipo/, 'mapa', 'Abriendo el mapa de la empresa.'],
]

// Devuelve lo que hizo, o null si no era una orden (entonces se le pregunta a Claude)
export function ordenar(texto: string): string | null {
  const t = norm(texto.trim())
  const v = useVentanas.getState()
  if (/^(arranca|empieza|inicia|lanza)\w* (el )?dia|^arrancar$/.test(t)) {
    useAgentes.getState().lanzarDia()
    v.abrir('agentes')
    return 'Arrancando el día: seis departamentos se ponen a trabajar.'
  }
  if (/vista espacial|espacial|3d/.test(t)) {
    v.setEspacial(true)
    return 'Vista espacial: todos tus agentes a la vez.'
  }
  if (/cerebro|notas|conocimiento/.test(t) && /^(abre|muestra|ver|ve a)/.test(t)) {
    v.abrir('mapa')
    useStore.getState().openBrain()
    return 'Abriendo el cerebro de la empresa.'
  }
  const correr = t.match(/^(corre|ejecuta|pon a trabajar|lanza)( a| al)? (.+)$/)
  if (correr) {
    const q = correr[3].replace(/^(el|la|agente) /, '')
    const m = MEMBERS.find((x) => x.kind === 'agent' && (x.id === q || norm(x.name).includes(q)))
    if (m) {
      useAgentes.getState().lanzar(m.id)
      v.abrir('agentes')
      return `${m.name} está trabajando.`
    }
  }
  if (/^(abre|muestra|ver|ve a|ensename)/.test(t) || t.split(' ').length <= 2) {
    for (const [re, id, dice] of APPS)
      if (re.test(t)) {
        v.abrir(id)
        return dice
      }
  }
  return null
}

// Pregunta a Claude (POST /api/preguntar) y va entregando el texto mientras llega
export async function preguntar(q: string, alEscribir: (texto: string) => void): Promise<{ ok: boolean; costo?: number }> {
  let texto = ''
  try {
    const r = await fetch('/api/preguntar', { method: 'POST', body: JSON.stringify({ q }) })
    if (!r.body) return { ok: false }
    const lector = r.body.pipeThrough(new TextDecoderStream()).getReader()
    let resto = ''
    let fin: { ok: boolean; costo?: number } = { ok: false }
    for (;;) {
      const { value, done } = await lector.read()
      if (done) break
      resto += value
      const lineas = resto.split('\n')
      resto = lineas.pop()!
      for (const l of lineas) {
        if (!l.trim()) continue
        const o = JSON.parse(l)
        if (o.t === 'texto') alEscribir((texto += o.d))
        if (o.t === 'fin') fin = { ok: o.ok, costo: o.costo }
        if (o.t === 'error') alEscribir((texto = o.d))
      }
    }
    return fin
  } catch {
    alEscribir('No pude hablar con Claude Code en este computador.')
    return { ok: false }
  }
}
