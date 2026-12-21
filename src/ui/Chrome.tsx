import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ChevronLeft, ChevronRight, CornerDownLeft, Inbox, Maximize2, Minimize2, PanelRight, Play, X } from 'lucide-react'
import { AREAS, AREA_BY_ID, MEMBERS, TOOLS } from '../data/org'
import { NOTES, NOTE_BY_ID, DOMAIN_BY_ID, SUGGESTED } from '../data/brain'
import { useStore } from '../store'
import { gasto, ktok, pendientes, resumenDia, usd, useAgentes } from '../agentes'
import type { Kind } from '../store'

export function Logo() {
  return (
    <span className="logo" aria-label="Forth">
      Forth
      <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
        <path d="M10.6 1.4 1.8 4.7l3.6 1.6 1.6 3.6z" fill="#FF5C22" stroke="#FF5C22" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

type FsDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void }
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void }

function FullscreenButton() {
  const doc = document as FsDoc
  const root = document.documentElement as FsEl
  const supported = !!(root.requestFullscreen || root.webkitRequestFullscreen)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const sync = () => setOn(!!(doc.fullscreenElement || doc.webkitFullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [doc])
  if (!supported) return null
  const toggle = () => {
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {})
      else doc.webkitExitFullscreen?.()
    } else if (root.requestFullscreen) root.requestFullscreen().catch(() => {})
    else root.webkitRequestFullscreen?.()
  }
  const label = on ? 'Salir de pantalla completa' : 'Pantalla completa'
  return (
    <button className="icon-btn icon-btn--ghost" onClick={toggle} aria-label={label} title={label}>
      {on ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
    </button>
  )
}

function AskBar() {
  const askBrain = useStore((s) => s.askBrain)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (text: string) => {
    if (!text.trim()) return
    askBrain(text.trim())
    setQ('')
    setOpen(false)
    ref.current?.blur()
  }

  return (
    <div className="ask">
      <form
        className="ask__field"
        onSubmit={(e) => {
          e.preventDefault()
          go(q)
        }}
      >
        <svg viewBox="0 0 12 12" width="13" height="13" aria-hidden="true" className="ask__arrow">
          <path d="M10.6 1.4 1.8 4.7l3.6 1.6 1.6 3.6z" fill="currentColor" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
        <input
          ref={ref}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Pregúntale algo al cerebro"
          aria-label="Pregúntale algo al cerebro"
        />
        <kbd>/</kbd>
        <button type="submit" className="ask__go" aria-label="Preguntar">
          <CornerDownLeft size={14} />
        </button>
      </form>
      <AnimatePresence>
        {open && (
          <motion.div className="ask__menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
            <p className="ask__hint">Preguntas para probar</p>
            {SUGGESTED.map((s) => (
              <button key={s.q} onMouseDown={(e) => e.preventDefault()} onClick={() => go(s.q)}>
                {s.q}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function TopBar() {
  const view = useStore((s) => s.view)
  const home = useStore((s) => s.home)
  const openBrain = useStore((s) => s.openBrain)
  const setRail = useStore((s) => s.setRail)
  const railOpen = useStore((s) => s.railOpen)
  return (
    <header className="top">
      <button className="brand" onClick={home} aria-label="Volver al mapa">
        <Logo />
        <span className="brand__product">OS</span>
      </button>
      <AskBar />
      <div className="top__right">
        <ArrancarDia />
        <Bandeja />
        <Medidor />
        <div className="seg" role="tablist" aria-label="Vista">
          <button role="tab" aria-selected={view !== 'brain'} className={view !== 'brain' ? 'is-on' : ''} onClick={home}>
            Mapa
          </button>
          <button role="tab" aria-selected={view === 'brain'} className={view === 'brain' ? 'is-on' : ''} onClick={openBrain}>
            Cerebro
          </button>
        </div>
        <button className="icon-btn rail-toggle" onClick={() => setRail(!railOpen)} aria-label="Mostrar leyenda y directorio">
          <PanelRight size={15} />
        </button>
        <FullscreenButton />
      </div>
    </header>
  )
}

// El botón de la toma principal: todos los departamentos trabajando a la vez
function ArrancarDia() {
  const runs = useAgentes((s) => s.runs)
  const dia = useAgentes((s) => s.dia)
  const lanzarDia = useAgentes((s) => s.lanzarDia)
  const home = useStore((s) => s.home)
  const r = dia && resumenDia(runs, dia)
  const busy = !!r && !r.terminado
  return (
    <button
      className={`arrancar${busy ? ' is-busy' : ''}`}
      disabled={busy}
      onClick={() => {
        home()
        lanzarDia()
      }}
    >
      <Play size={14} />
      {busy ? `Trabajando ${r.listos}/${r.total}` : 'Arrancar el día'}
    </button>
  )
}

// Resumen cuando el día termina de arrancar
export function DiaCard() {
  const runs = useAgentes((s) => s.runs)
  const dia = useAgentes((s) => s.dia)
  const cerrarDia = useAgentes((s) => s.cerrarDia)
  const select = useStore((s) => s.select)
  const r = dia && resumenDia(runs, dia)
  return (
    <AnimatePresence>
      {r?.terminado && (
        <motion.div className="dia" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
          <button className="answer__close" onClick={cerrarDia} aria-label="Cerrar">
            <X size={15} />
          </button>
          <p className="dia__k">Día arrancado</p>
          <p className="dia__big">
            {r.total} departamentos trabajaron en {r.segundos.toFixed(0)} s por {usd(r.costo)}
          </p>
          <p className="dia__sub">
            {r.aprobaciones ? `${r.aprobaciones} ${r.aprobaciones === 1 ? 'agente espera' : 'agentes esperan'} tu aprobación.` : 'Nada espera tu aprobación.'}{' '}
            {r.aprobaciones > 0 && <button onClick={() => select({ kind: 'aprobaciones' })}>Revisar</button>}
            {r.aprobaciones > 0 && ' · '}
            <button onClick={() => select({ kind: 'gasto' })}>Ver el gasto</button>
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Lo que espera una decisión humana
function Bandeja() {
  const n = useAgentes((s) => pendientes(s.runs).length)
  const select = useStore((s) => s.select)
  return (
    <button className={`bandeja${n ? ' has' : ''}`} onClick={() => select({ kind: 'aprobaciones' })} title="Aprobaciones pendientes" aria-label={`${n} aprobaciones pendientes`}>
      <Inbox size={15} />
      {n > 0 && <b>{n}</b>}
    </button>
  )
}

// Gasto de hoy siempre a la vista; abre el panel con el desglose
function Medidor() {
  const runs = useAgentes((s) => s.runs)
  const select = useStore((s) => s.select)
  const g = gasto(runs)
  return (
    <button className="medidor" onClick={() => select({ kind: 'gasto' })} title="Ver el gasto de los agentes">
      <span className="medidor__k">Hoy</span>
      <b>{usd(g.hoy)}</b>
      <span className="medidor__t">{ktok(g.tokensHoy)} tokens</span>
    </button>
  )
}

// Respuesta del cerebro, escrita letra por letra, con las notas citadas
export function AnswerCard() {
  const ask = useStore((s) => s.ask)
  const clearAsk = useStore((s) => s.clearAsk)
  const select = useStore((s) => s.select)
  const setHoverNote = useStore((s) => s.setHoverNote)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!ask) return
    setN(0)
    let raf = 0
    const t0 = performance.now()
    const tick = () => {
      const k = Math.floor((performance.now() - t0 - 500) / 14)
      setN(Math.max(0, k))
      if (k < ask.a.length) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [ask])

  return (
    <AnimatePresence>
      {ask && (
        <motion.div
          key={ask.at}
          className="answer"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <button className="answer__close" onClick={clearAsk} aria-label="Cerrar respuesta">
            <X size={15} />
          </button>
          <p className="answer__q">{ask.q}</p>
          <p className="answer__a">
            {n === 0 ? <span className="answer__thinking">Buscando en {NOTES.length} notas</span> : ask.a.slice(0, n)}
            {n > 0 && n < ask.a.length && <span className="caret" />}
          </p>
          {ask.cites.length > 0 && n >= ask.a.length && (
            <div className="answer__cites">
              <span>Fuentes</span>
              {ask.cites.map((c, i) => (
                <button
                  key={c}
                  onClick={() => select({ kind: 'note', id: c })}
                  onMouseEnter={() => setHoverNote(c)}
                  onMouseLeave={() => setHoverNote(null)}
                  style={{ ['--c' as string]: DOMAIN_BY_ID[NOTE_BY_ID[c].domain].color }}
                >
                  <sup>{i + 1}</sup>
                  {NOTE_BY_ID[c].title}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Controles dentro del lienzo: volver y paginador de áreas
export function StageControls() {
  const view = useStore((s) => s.view)
  const pillar = useStore((s) => s.pillar)
  const home = useStore((s) => s.home)
  const stepPillar = useStore((s) => s.stepPillar)
  const busy = useAgentes((s) => s.runs.filter((r) => r.status === 'corriendo').length)
  return (
    <>
      {view !== 'radial' && (
        <button className="stage-back" onClick={home}>
          <ArrowLeft size={14} />
          Volver al mapa
        </button>
      )}
      <AnimatePresence>
        {view === 'pillar' && (
          <motion.div className="pager" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <button onClick={() => stepPillar(-1)} aria-label="Área anterior">
              <ChevronLeft size={16} />
            </button>
            <span style={{ color: AREA_BY_ID[pillar].color }}>{AREA_BY_ID[pillar].name}</span>
            <button onClick={() => stepPillar(1)} aria-label="Área siguiente">
              <ChevronRight size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <p className={`status${busy ? ' is-busy' : ''}`}>
        <i />
        {busy ? `${busy} ${busy === 1 ? 'agente trabajando' : 'agentes trabajando'} con Claude en este computador` : 'Agentes conectados a Claude en este computador'}
      </p>
    </>
  )
}

const KINDS: { k: Kind; label: string; count: number }[] = [
  { k: 'pillar', label: 'Áreas', count: AREAS.length },
  { k: 'sop', label: 'Tareas', count: MEMBERS.length },
  { k: 'agent', label: 'Agentes de IA', count: MEMBERS.filter((m) => m.kind === 'agent').length },
  { k: 'human', label: 'Personas', count: MEMBERS.filter((m) => m.kind === 'human').length },
  { k: 'tool', label: 'Herramientas', count: TOOLS.length },
]

function LegendIcon({ k }: { k: Kind }) {
  return (
    <svg viewBox="-12 -12 24 24" width="18" height="18" aria-hidden="true" className={`lg lg--${k}`}>
      {k === 'pillar' && <circle r={8} />}
      {k === 'sop' && <rect x={-6} y={-6} width={12} height={12} rx={3} />}
      {k === 'agent' && (
        <>
          <circle r={8} />
          <path d="M4 -4 L-4.3 -0.8 L-0.6 0.6 L0.8 4.3 Z" />
        </>
      )}
      {k === 'human' && (
        <>
          <circle r={8} />
          <circle cy={-2} r={2.2} className="lg__ico" />
          <path d="M-4 4.5c0-2.4 1.8-3.8 4-3.8s4 1.4 4 3.8" className="lg__ico" />
        </>
      )}
      {k === 'tool' && <path d="M0 -8 L7 -4 L7 4 L0 8 L-7 4 L-7 -4 Z" />}
    </svg>
  )
}

export function Rail() {
  const hidden = useStore((s) => s.hidden)
  const toggleKind = useStore((s) => s.toggleKind)
  const select = useStore((s) => s.select)
  const setHovered = useStore((s) => s.setHovered)
  const railOpen = useStore((s) => s.railOpen)
  const setRail = useStore((s) => s.setRail)
  const [q, setQ] = useState('')
  const list = MEMBERS.filter((m) => !q || (m.name + ' ' + m.role).toLowerCase().includes(q.toLowerCase()))
  return (
    <aside className={`rail${railOpen ? ' is-open' : ''}`}>
      <button className="rail__close" onClick={() => setRail(false)} aria-label="Cerrar">
        <X size={15} />
      </button>
      <section className="rail__sec">
        <h3 className="sec__title">Qué ves</h3>
        <div className="legend">
          {KINDS.map(({ k, label, count }) => (
            <button key={k} className={`legend__row${hidden[k] ? ' is-off' : ''}`} onClick={() => toggleKind(k)} aria-pressed={!hidden[k]}>
              <LegendIcon k={k} />
              <span>{label}</span>
              <b>{count}</b>
            </button>
          ))}
          <div className="legend__row legend__row--static">
            <svg viewBox="-12 -12 24 24" width="18" height="18" aria-hidden="true" className="lg lg--note">
              <path d="M5 -5 L-5.4 -1 L-0.8 0.8 L1 5.4 Z" />
            </svg>
            <span>Notas del cerebro</span>
            <b>{NOTES.length}</b>
          </div>
        </div>
        <p className="fine">Toca un tipo para ocultarlo del mapa.</p>
      </section>
      <section className="rail__sec rail__sec--grow">
        <h3 className="sec__title">Directorio</h3>
        <input className="rail__search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un agente o persona" aria-label="Buscar en el directorio" />
        <div className="dir">
          {list.map((m) => (
            <button
              key={m.id}
              className="dir__row"
              onClick={() => {
                select({ kind: 'member', id: m.id })
                setRail(false)
              }}
              onMouseEnter={() => setHovered(`a:${m.id}`)}
              onMouseLeave={() => setHovered(null)}
            >
              <span className={`dir__ico dir__ico--${m.kind}`} />
              <span className="dir__name">{m.name}</span>
              <span className="dir__area" style={{ color: AREA_BY_ID[m.area].color }}>
                {AREA_BY_ID[m.area].name}
              </span>
            </button>
          ))}
        </div>
      </section>
    </aside>
  )
}
