// Consola de agentes: todas las ejecuciones, las que están corriendo arriba, con lo último que escribieron.
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, TriangleAlert } from 'lucide-react'
import { AREA_BY_ID, MEMBER_BY_ID } from '../data/org'
import { usd, useAgentes } from '../agentes'
import type { Run } from '../agentes'
import { useStore } from '../store'

const plano = (t: string) => t.replace(/\*\*/g, '').replace(/\s*\[[a-z]+-\d+\]/g, '').replace(/\s+/g, ' ').trim()

// Mientras trabaja: lo último que escribió. Al terminar: su resultado.
function resumen(r: Run) {
  if (r.status !== 'corriendo') return plano(r.text.split('\n')[0].replace(/^\*\*Resultado:\*\*\s*/, ''))
  const t = plano(r.text.replace(/\n-\s/g, ' · '))
  if (t.length <= 110) return t
  const cut = t.slice(-110)
  return '…' + cut.slice(cut.indexOf(' ') + 1)
}

function Fila({ r }: { r: Run }) {
  const select = useStore((s) => s.select)
  const m = MEMBER_BY_ID[r.member]
  const area = AREA_BY_ID[m.area]
  return (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`cfila cfila--${r.status}`}
      style={{ ['--c' as string]: area.color }}
      onClick={() => select({ kind: 'member', id: r.member })}
    >
      <span className="cfila__head">
        <span className="cfila__dot" />
        <b>{m.name}</b>
        <span className="cfila__area">{area.name}</span>
        <span className="cfila__st">
          {r.status === 'corriendo' ? 'trabajando' : r.status === 'listo' ? <><Check size={12} />{(r.ms / 1000).toFixed(1)} s · {usd(r.costo)}</> : <><TriangleAlert size={12} />error</>}
        </span>
      </span>
      <span className="cfila__txt">{resumen(r) || 'Leyendo sus notas del cerebro…'}</span>
    </motion.button>
  )
}

export function Consola() {
  const runs = useAgentes((s) => s.runs)
  const [open, setOpen] = useState(true)
  if (!runs.length) return null
  const busy = runs.filter((r) => r.status === 'corriendo')
  const list = runs.slice(0, Math.max(3, busy.length))
  return (
    <div className={`consola${open ? '' : ' is-closed'}`}>
      <button className="consola__head" onClick={() => setOpen(!open)}>
        <span className={`consola__led${busy.length ? ' is-on' : ''}`} />
        <span className="consola__title">Agentes en vivo</span>
        <span className="consola__count">{busy.length ? `${busy.length} trabajando` : `${runs.length} ejecuciones`}</span>
        <ChevronDown size={15} className="consola__chev" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div className="consola__list" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}>
            {list.map((r) => <Fila key={r.id} r={r} />)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
