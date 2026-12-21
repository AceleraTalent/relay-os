// Escritorio de agentes: una ventana tipo terminal por agente, escribiendo en vivo.
import { Fragment, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { RotateCw } from 'lucide-react'
import { AREA_BY_ID, MEMBER_BY_ID } from '../data/org'
import { inicioDeHoy, ktok, pideAprobacion, usd, useAgentes } from '../agentes'
import type { Run } from '../agentes'
import { useStore } from '../store'

const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*|\[[a-z]+-\d+\])/g).map((p, i) =>
    p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b>
    : /^\[[a-z]+-\d+\]$/.test(p) ? <span key={i} className="term__cite">{p}</span>
    : <Fragment key={i}>{p}</Fragment>,
  )
}

export function TerminalAgente({ run, i }: { run: Run; i: number }) {
  const m = MEMBER_BY_ID[run.member]
  const area = AREA_BY_ID[m.area]
  const lanzar = useAgentes((s) => s.lanzar)
  const decidir = useAgentes((s) => s.decidir)
  const select = useStore((s) => s.select)
  const body = useRef<HTMLDivElement>(null)
  const live = run.status === 'corriendo'
  const lines = run.text.split('\n').filter((l) => l.trim())

  // Mientras escribe, la terminal se desplaza sola hasta el final
  useEffect(() => {
    if (live && body.current) body.current.scrollTop = body.current.scrollHeight
  }, [run.text, live])

  return (
    <motion.section
      className={`term term--${run.status}`}
      style={{ ['--c' as string]: area.color }}
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
    >
      <header className="term__bar">
        <span className="term__dots">
          <i />
          <i />
          <i />
        </span>
        <button className="term__title" onClick={() => select({ kind: 'member', id: m.id })}>
          <b>{m.name}</b>
          <span>{area.name}</span>
        </button>
        <span className="term__st">
          {live ? 'trabajando' : run.status === 'error' ? 'error' : `${(run.ms / 1000).toFixed(1)} s`}
        </span>
        <button className="term__again" onClick={() => lanzar(m.id)} disabled={live} aria-label={`Ejecutar ${m.name} otra vez`} title="Ejecutar otra vez">
          <RotateCw size={13} />
        </button>
      </header>
      <div className="term__body" ref={body}>
        <p className="term__cmd">
          <span className="term__host">forth@{slug(m.name)}</span> <span className="term__dim">~ %</span> claude -p “{m.sop.name}”
        </p>
        <p className="term__dim">↳ cerebro: {m.kb.length} notas · {m.kb.join(' ')}</p>
        {lines.map((l, j) => {
          const bullet = /^[-•*]\s/.test(l)
          return (
            <p key={j} className={bullet ? 'term__li' : 'term__p'}>
              {inline(bullet ? l.replace(/^[-•*]\s/, '') : l)}
              {live && j === lines.length - 1 && <span className="term__caret" />}
            </p>
          )
        })}
        {live && !lines.length && (
          <p className="term__dim">
            pensando<span className="term__caret" />
          </p>
        )}
        {run.status === 'listo' && (
          <p className="term__ok">
            ✓ listo · {ktok(run.tokens)} tokens · {usd(run.costo)} · {run.modelo.replace('claude-', '')}
          </p>
        )}
        {run.status === 'error' && <p className="term__err">✗ {run.text || 'falló'}</p>}
      </div>
      {pideAprobacion(run) && (
        <footer className="term__foot">
          {run.decision ? (
            <span className={`decidido--${run.decision}`}>{run.decision === 'aprobado' ? '✓ Aprobado' : '✗ Rechazado'}</span>
          ) : (
            <>
              <span className="term__flag">⚑ Pide aprobación</span>
              <button className="term__si" onClick={() => decidir(run.id, 'aprobado')}>
                Aprobar
              </button>
              <button className="term__no" onClick={() => decidir(run.id, 'rechazado')}>
                Rechazar
              </button>
            </>
          )}
        </footer>
      )}
    </motion.section>
  )
}

// Las terminales a mostrar: el día que se lanzó, o la última ejecución de cada agente (las que corren primero)
export function delDia(runs: Run[], dia: { ids: string[] } | null, max = 6) {
  const ultimas: Run[] = []
  const vistos = new Set<string>()
  for (const r of [...runs.filter((x) => x.status === 'corriendo'), ...runs]) {
    if (vistos.has(r.member)) continue
    if (dia && !dia.ids.includes(r.member) && r.status !== 'corriendo') continue
    vistos.add(r.member)
    ultimas.push(r)
  }
  return ultimas.slice(0, max)
}

export function Escritorio() {
  const runs = useAgentes((s) => s.runs)
  const dia = useAgentes((s) => s.dia)
  const lista = delDia(runs, dia)
  const busy = runs.filter((r) => r.status === 'corriendo').length
  const hoy = runs.filter((r) => r.at >= inicioDeHoy()).length
  return (
    <div className="escritorio">
      <div className="escritorio__head">
        <h1>
          Escritorio <em>de agentes</em>
        </h1>
        <p>
          {busy ? <b>{busy} trabajando ahora</b> : 'Todos en pausa'} · {hoy} ejecuciones hoy · cada uno es un <code>claude -p</code> en este computador
        </p>
      </div>
      <div className={`escritorio__grid n${lista.length}`}>
        {lista.map((r, i) => (
          <TerminalAgente key={r.member} run={r} i={i} />
        ))}
      </div>
    </div>
  )
}
