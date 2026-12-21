// Muestra la salida de un agente: negritas y viñetas sencillas, con cursor mientras escribe.
import { Fragment } from 'react'
import type { Run } from '../agentes'

function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*|\[[a-z]+-\d+\])/g).map((p, i) =>
    p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong>
    : /^\[[a-z]+-\d+\]$/.test(p) ? <span key={i} className="cite">{p.slice(1, -1)}</span>
    : <Fragment key={i}>{p}</Fragment>,
  )
}

export function Salida({ run }: { run: Run }) {
  const lines = run.text.split('\n').filter((l) => l.trim())
  const live = run.status === 'corriendo'
  return (
    <div className={`salida salida--${run.status}`}>
      {!lines.length && live && <p className="salida__wait">Pensando…</p>}
      {lines.map((l, i) => {
        const last = i === lines.length - 1
        const bullet = /^[-•*]\s/.test(l)
        const body = (
          <>
            {inline(bullet ? l.replace(/^[-•*]\s/, '') : l)}
            {live && last && <span className="caret" />}
          </>
        )
        return bullet ? <p key={i} className="salida__li">{body}</p> : <p key={i}>{body}</p>
      })}
    </div>
  )
}
