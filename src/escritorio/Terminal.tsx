// Terminal de Forth: banner, registro en vivo de cada `claude -p` y un prompt para dar órdenes o preguntar.
import { useEffect, useRef, useState } from 'react'
import { AREA_BY_ID, MEMBERS, MEMBER_BY_ID } from '../data/org'
import { gasto, ktok, pendientes, usd, useAgentes } from '../agentes'
import { ordenar, preguntar } from './forth'

// «FORTH OS» en letras de bloque; cada fila con su color
const LETRAS: Record<string, string[]> = {
  F: ['█████', '█    ', '████ ', '█    ', '█    '],
  O: [' ███ ', '█   █', '█   █', '█   █', ' ███ '],
  R: ['████ ', '█   █', '████ ', '█  █ ', '█   █'],
  T: ['█████', '  █  ', '  █  ', '  █  ', '  █  '],
  H: ['█   █', '█   █', '█████', '█   █', '█   █'],
  S: [' ████', '█    ', ' ███ ', '    █', '████ '],
  ' ': ['  ', '  ', '  ', '  ', '  '],
}
const FILAS = ['#3dff7a', '#2fe0c8', '#5b6bff', '#a35bff', '#ff4fd8']
const BANNER = [0, 1, 2, 3, 4].map((f) => [...'FORTH OS'].map((c) => LETRAS[c][f]).join(' '))

const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const resultado = (t: string) => (t.match(/\*\*Resultado:\*\*\s*([^\n]+)/)?.[1] ?? '').replace(/\*\*/g, '')

type Linea = { k: 'yo' | 'forth' | 'info'; t: string }

const DEMO = 'Claude Code no está instalado'
const SIMULACION = 'Forth OS · demo'

export function Terminal() {
  const runs = useAgentes((s) => s.runs)
  const [abierta] = useState(() => Date.now())
  const [lineas, setLineas] = useState<Linea[]>([])
  const [q, setQ] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [claude, setClaude] = useState('')
  const cuerpo = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/estado')
      .then((r) => r.json())
      .then((e) => setClaude(e.demo ? SIMULACION : e.claude ? `Claude Code ${e.claude} · ${e.modelo}` : DEMO))
      .catch(() => setClaude(DEMO))
  }, [])

  // Las ejecuciones de esta sesión, en orden
  const sesion = runs.filter((r) => r.at >= abierta).sort((a, b) => a.at - b.at)

  useEffect(() => {
    cuerpo.current?.scrollTo({ top: cuerpo.current.scrollHeight })
  }, [runs, lineas])

  const decir = (l: Linea) => setLineas((x) => [...x, l])

  const enviar = async (texto: string) => {
    const t = texto.trim()
    if (!t) return
    setQ('')
    decir({ k: 'yo', t })
    const n = t.toLowerCase()
    if (n === 'limpiar' || n === 'clear') return setLineas([])
    if (n === 'ayuda' || n === 'help') {
      return decir({
        k: 'info',
        t: 'arrancar el día · corre <agente> · agentes · gasto · bandeja · vista espacial · limpiar\nCualquier otra cosa se la pregunto a Claude.',
      })
    }
    if (n === 'agentes') {
      return decir({ k: 'info', t: MEMBERS.filter((m) => m.kind === 'agent').map((m) => `${m.id.padEnd(7)} ${m.name}`).join('\n') })
    }
    if (n === 'gasto') {
      const g = gasto(useAgentes.getState().runs)
      return decir({ k: 'info', t: `hoy ${usd(g.hoy)} · ${ktok(g.tokensHoy)} tokens · semana ${usd(g.semana)} · mes ${usd(g.mes)}` })
    }
    const hecho = ordenar(t)
    if (hecho) return decir({ k: 'forth', t: hecho })
    setOcupado(true)
    const i = lineas.length + 1
    decir({ k: 'forth', t: '' })
    await preguntar(t, (txt) => setLineas((x) => x.map((l, j) => (j === i ? { ...l, t: txt } : l))))
    setOcupado(false)
  }

  const pend = pendientes(runs).length

  return (
    <div className="fterm" onClick={() => campo.current?.focus()}>
      <div className="fterm__top">
        <span>Terminal</span>
        <b className={`fterm__ok${claude === DEMO ? ' is-demo' : ''}`}>{claude === DEMO ? 'Modo demo' : claude === SIMULACION ? 'Demo' : claude ? 'Conectada' : '…'}</b>
        <span className="fterm__modo">{claude}</span>
      </div>
      <div className="fterm__body" ref={cuerpo}>
        <p className="fterm__modo2">{claude === SIMULACION ? '[Modo: demo · 30 agentes con respuestas reales de ejemplo]' : claude === DEMO ? '[Modo: demo · sin Claude Code, los agentes repiten respuestas de ejemplo]' : '[Modo: local · tu plan de Claude · sin API keys]'}</p>
        <div className="fterm__banner">
          <pre>
            {BANNER.map((f, i) => (
              <span key={i} style={{ color: FILAS[i] }}>
                {f}
                {'\n'}
              </span>
            ))}
          </pre>
          <p>Forth OS · Terminal de agentes v1.0</p>
        </div>
        <p className="fterm__dim">Escribe una orden o una pregunta. «ayuda» muestra lo que entiendo.</p>
        <p className="fterm__dim">
          {MEMBERS.filter((m) => m.kind === 'agent').length} agentes listos · {pend} {pend === 1 ? 'decisión espera' : 'decisiones esperan'} tu aprobación
        </p>

        {sesion.map((r) => {
          const m = MEMBER_BY_ID[r.member]
          const c = AREA_BY_ID[m.area].color
          const res = resultado(r.text)
          const ultima = r.text.trim().split('\n').filter(Boolean).pop()?.replace(/\*\*/g, '') ?? ''
          return (
            <div key={r.id} className="fterm__run">
              <p>
                <span className="fterm__p">forth@{slug(m.name)} ~ %</span> claude -p "{m.sop.name}"
              </p>
              {r.status === 'corriendo' ? (
                <p style={{ color: c }}>
                  ▸ {ultima.slice(-110) || 'pensando…'}
                  <i className="fterm__caret" />
                </p>
              ) : r.status === 'error' ? (
                <p className="fterm__err">✗ {r.text.slice(-160)}</p>
              ) : (
                <>
                  <p style={{ color: c }}>✓ {res || ultima}</p>
                  <p className="fterm__dim">
                    {(r.ms / 1000).toFixed(1)} s · {ktok(r.tokens)} tokens · {usd(r.costo)}
                  </p>
                </>
              )}
            </div>
          )
        })}

        {lineas.map((l, i) =>
          l.k === 'yo' ? (
            <p key={i}>
              <span className="fterm__p">forth@estudio ~ %</span> {l.t}
            </p>
          ) : (
            <p key={i} className={l.k === 'forth' ? 'fterm__forth' : 'fterm__info'}>
              {l.k === 'forth' && <b>FORTH: </b>}
              {l.t || <i className="fterm__caret" />}
            </p>
          ),
        )}

        <form
          className="fterm__prompt"
          onSubmit={(e) => {
            e.preventDefault()
            if (!ocupado) enviar(q)
          }}
        >
          <span className="fterm__p">forth@estudio ~ %</span>
          <input ref={campo} value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} aria-label="Orden para Forth" />
          {!q && <i className="fterm__caret" />}
        </form>
      </div>
    </div>
  )
}
