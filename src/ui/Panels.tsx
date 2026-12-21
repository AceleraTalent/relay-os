import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, BookOpen, Check, Database, FileText, Play, Search, Wrench, X } from 'lucide-react'
import { AREAS, AREA_BY_ID, LEVEL_LABEL, MEMBERS, MEMBER_BY_ID, TOOL_BY_ID } from '../data/org'
import type { AreaId, Level } from '../data/org'
import { CHUNK_COUNT, DOMAINS, DOMAIN_BY_ID, LINK_COUNT, NOTES, NOTE_BY_ID } from '../data/brain'
import type { DomainId } from '../data/brain'
import { useStore } from '../store'
import { gasto, ktok, lastRunOf, loQuePide, pendientes, pideAprobacion, usd, useAgentes } from '../agentes'
import type { Run } from '../agentes'
import { Salida } from './Salida'

function Shell({ children, onClose, tone }: { children: React.ReactNode; onClose: () => void; tone?: string }) {
  return (
    <motion.aside
      className="panel"
      style={{ ['--tone' as string]: tone ?? '#B0E5EE' }}
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <button className="panel__close" onClick={onClose} aria-label="Cerrar ficha">
        <X size={16} />
      </button>
      <div className="panel__scroll">{children}</div>
    </motion.aside>
  )
}

function Section({ icon, title, children }: { icon?: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="sec">
      <h3 className="sec__title">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  )
}

function Chip({ color, children, onClick }: { color?: string; children: React.ReactNode; onClick?: () => void }) {
  const C = onClick ? 'button' : 'span'
  return (
    <C className={`chip${onClick ? ' chip--btn' : ''}`} style={{ ['--c' as string]: color ?? '#B0E5EE' }} onClick={onClick}>
      <i />
      {children}
    </C>
  )
}

function NoteChips({ ids }: { ids: string[] }) {
  const select = useStore((s) => s.select)
  const setHoverNote = useStore((s) => s.setHoverNote)
  return (
    <div className="notes-list">
      {ids.map((id) => {
        const n = NOTE_BY_ID[id]
        return (
          <button
            key={id}
            className="note-row"
            onClick={() => select({ kind: 'note', id })}
            onMouseEnter={() => setHoverNote(id)}
            onMouseLeave={() => setHoverNote(null)}
          >
            <span className="note-row__dot" style={{ background: DOMAIN_BY_ID[n.domain].color }} />
            <span className="note-row__title">{n.title}</span>
            <span className="note-row__meta">{DOMAIN_BY_ID[n.domain].name}</span>
          </button>
        )
      })}
    </div>
  )
}

const LEVELS: Level[] = ['humano', 'asistido', 'autonomo']

function SopPanel({ id }: { id: string }) {
  const x = MEMBER_BY_ID[id]
  const area = AREA_BY_ID[x.area]
  const select = useStore((s) => s.select)
  const close = useStore((s) => s.select)
  return (
    <Shell onClose={() => close(null)} tone={area.color}>
      <div className="panel__kicker">
        <Chip color={area.color}>{area.name}</Chip>
        <span className="panel__type">Tarea</span>
      </div>
      <h2 className="panel__title">{x.sop.name}</h2>

      <Section title="Qué reemplaza">
        <p className="quote">{x.sop.replaces}</p>
      </Section>

      <Section title="La escalera">
        <ol className="ladder">
          {LEVELS.map((lv, i) => (
            <li key={lv} className={`ladder__row${x.sop.level === lv ? ' is-on' : ''}`}>
              <span className="ladder__label">{LEVEL_LABEL[lv]}</span>
              <span className="ladder__text">{x.sop.ladder[i]}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="El rol humano">
        <p className="body">{x.sop.human}</p>
      </Section>

      <Section title="Lo hace">
        <button className="who" onClick={() => select({ kind: 'member', id: x.id })}>
          <span className={`who__ico who__ico--${x.kind}`} />
          <span>
            <strong>{x.name}</strong>
            <small>{x.kind === 'human' ? 'Persona' : 'Agente de IA'}</small>
          </span>
        </button>
      </Section>

      <Section icon={<Wrench size={13} />} title="Herramientas">
        <div className="chips">
          {x.tools.map((t) => (
            <Chip key={t} onClick={() => select({ kind: 'tool', id: t })}>
              {TOOL_BY_ID[t].name}
            </Chip>
          ))}
        </div>
      </Section>

      <Section icon={<BookOpen size={13} />} title="Notas que consulta en el cerebro">
        <NoteChips ids={x.kb} />
      </Section>

      <Section title="El SOP, paso a paso">
        <ol className="steps">
          {x.sop.steps.map((s, i) => (
            <li key={i}>
              <span className="steps__n">{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </Section>
    </Shell>
  )
}

function MemberPanel({ id }: { id: string }) {
  const x = MEMBER_BY_ID[id]
  const area = AREA_BY_ID[x.area]
  const select = useStore((s) => s.select)
  return (
    <Shell onClose={() => select(null)} tone={area.color}>
      <div className="panel__kicker">
        <Chip color={area.color}>{area.name}</Chip>
        <span className="panel__type">{x.kind === 'human' ? 'Persona' : 'Agente de IA'}</span>
      </div>
      <h2 className="panel__title">{x.name}</h2>
      <p className="panel__lead">{x.role}</p>

      <Section title="Su tarea">
        <button className="task" onClick={() => select({ kind: 'sop', id: x.id })}>
          <span className="task__name">{x.sop.name}</span>
          <span className={`level level--${x.sop.level}`}>{LEVEL_LABEL[x.sop.level]}</span>
        </button>
      </Section>

      <Section icon={<Wrench size={13} />} title="Herramientas conectadas">
        <div className="chips">
          {x.tools.map((t) => (
            <Chip key={t} onClick={() => select({ kind: 'tool', id: t })}>
              {TOOL_BY_ID[t].name}
            </Chip>
          ))}
        </div>
      </Section>

      {x.kind === 'agent' && <EnVivo id={x.id} />}

      <Section icon={<BookOpen size={13} />} title="Responde desde estas notas">
        <NoteChips ids={x.kb} />
      </Section>
    </Shell>
  )
}

// Ejecuta al agente de verdad (claude -p en tu computador) y muestra lo que va escribiendo
function EnVivo({ id }: { id: string }) {
  const run = useAgentes((s) => lastRunOf(s.runs, id))
  const lanzar = useAgentes((s) => s.lanzar)
  const live = run?.status === 'corriendo'
  return (
    <Section title="En vivo">
      <button className="run-btn" onClick={() => lanzar(id)} disabled={live}>
        <Play size={14} />
        {live ? 'Trabajando…' : run ? 'Ejecutar otra vez' : 'Ejecutar ahora'}
      </button>
      {run && <Salida run={run} />}
      {run && pideAprobacion(run) && <Decidir run={run} />}
      {run && run.status === 'listo' && (
        <p className="run-meta">
          Terminó en {(run.ms / 1000).toFixed(1)} s con {run.modelo.replace('claude-', '')} · {ktok(run.tokens)} tokens · {usd(run.costo)}
        </p>
      )}
    </Section>
  )
}

function ToolPanel({ id }: { id: string }) {
  const t = TOOL_BY_ID[id]
  const select = useStore((s) => s.select)
  const users = MEMBERS.filter((m) => m.tools.includes(id))
  return (
    <Shell onClose={() => select(null)} tone="#3A38FF">
      <div className="panel__kicker">
        <span className="panel__type">Herramienta</span>
      </div>
      <h2 className="panel__title">{t.name}</h2>
      <p className="panel__lead">{t.kind}</p>
      <Section title={`La usan ${users.length} ${users.length === 1 ? 'miembro' : 'miembros'} del equipo`}>
        <div className="list">
          {users.map((m) => (
            <button key={m.id} className="list__row" onClick={() => select({ kind: 'member', id: m.id })}>
              <span className="list__dot" style={{ background: AREA_BY_ID[m.area].color }} />
              <span className="list__main">{m.name}</span>
              <span className="list__meta">{AREA_BY_ID[m.area].name}</span>
            </button>
          ))}
        </div>
      </Section>
      <p className="fine">En la demo la conexión no está activa. En producción, cada agente recibe solo los permisos que su tarea necesita.</p>
    </Shell>
  )
}

function PillarPanel({ id }: { id: AreaId }) {
  const a = AREA_BY_ID[id]
  const select = useStore((s) => s.select)
  const home = useStore((s) => s.home)
  const ms = MEMBERS.filter((m) => m.area === id)
  const auto = ms.filter((m) => m.sop.level === 'autonomo').length
  return (
    <Shell onClose={home} tone={a.color}>
      <div className="panel__kicker">
        <span className="panel__type">Área</span>
      </div>
      <h2 className="panel__title" style={{ color: a.color }}>
        {a.name}
      </h2>
      <p className="panel__lead">{a.mission}</p>
      <div className="stats">
        <div>
          <b>{ms.filter((m) => m.kind === 'agent').length}</b>
          <span>agentes</span>
        </div>
        <div>
          <b>{ms.length}</b>
          <span>tareas</span>
        </div>
        <div>
          <b>{auto}</b>
          <span>autónomas</span>
        </div>
      </div>
      <Section title="Tareas del área">
        <div className="list">
          {ms.map((m) => (
            <button key={m.id} className="list__row" onClick={() => select({ kind: 'sop', id: m.id })}>
              <span className={`level-dot level-dot--${m.sop.level}`} />
              <span className="list__main">{m.sop.name}</span>
              <span className="list__meta">{m.name}</span>
            </button>
          ))}
        </div>
      </Section>
    </Shell>
  )
}

function NotePanel({ id }: { id: string }) {
  const n = NOTE_BY_ID[id]
  const d = DOMAIN_BY_ID[n.domain]
  const select = useStore((s) => s.select)
  return (
    <Shell onClose={() => select({ kind: 'brain' })} tone={d.color}>
      <button className="back" onClick={() => select({ kind: 'brain' })}>
        <ArrowLeft size={14} />
        Volver al cerebro
      </button>
      <div className="panel__kicker">
        <Chip color={d.color}>{d.name}</Chip>
        <span className="panel__type">Nota</span>
      </div>
      <h2 className="panel__title panel__title--serif">{n.title}</h2>
      <p className="panel__lead">{n.summary}</p>
      <div className="path">
        <FileText size={13} />
        cerebro/{d.folder}/{n.title.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')}.md
        <span>editada hace {n.edited} {n.edited === 1 ? 'día' : 'días'}</span>
      </div>
      <Section title={`Enlazada con ${n.links.length} notas`}>
        <NoteChips ids={n.links} />
      </Section>
      <Section title="La consultan">
        {n.usedBy.length ? (
          <div className="list">
            {n.usedBy.map((mid) => {
              const m = MEMBER_BY_ID[mid]
              return (
                <button key={mid} className="list__row" onClick={() => select({ kind: 'member', id: mid })}>
                  <span className="list__dot" style={{ background: AREA_BY_ID[m.area].color }} />
                  <span className="list__main">{m.name}</span>
                  <span className="list__meta">{AREA_BY_ID[m.area].name}</span>
                </button>
              )
            })}
          </div>
        ) : (
          <p className="body muted">Ningún agente la cita directamente; queda disponible para búsquedas.</p>
        )}
      </Section>
    </Shell>
  )
}

function BrainPanel() {
  const home = useStore((s) => s.home)
  const [q, setQ] = useState('')
  const [dom, setDom] = useState<DomainId | null>(null)
  const linksByDomain = useMemo(
    () => DOMAINS.map((d) => ({ d, v: NOTES.filter((n) => n.domain === d.id).reduce((s, n) => s + n.links.length, 0) })),
    [],
  )
  const max = Math.max(...linksByDomain.map((x) => x.v))
  const list = useMemo(() => {
    const nq = q.trim().toLowerCase()
    return NOTES.filter((n) => (!dom || n.domain === dom) && (!nq || (n.title + ' ' + n.summary).toLowerCase().includes(nq)))
      .sort((a, b) => b.links.length - a.links.length)
      .slice(0, 14)
  }, [q, dom])

  return (
    <Shell onClose={home} tone="#FF5C22">
      <div className="panel__kicker">
        <span className="panel__type">Base de conocimiento</span>
      </div>
      <h2 className="panel__title panel__title--serif">
        El cerebro <em>de Forth.</em>
      </h2>
      <p className="panel__lead">Todo lo que la empresa sabe, en notas enlazadas. Cada agente responde desde aquí, con la fuente citada.</p>

      <div className="stats stats--4">
        <div>
          <b>{NOTES.length}</b>
          <span>notas</span>
        </div>
        <div>
          <b>{LINK_COUNT}</b>
          <span>enlaces</span>
        </div>
        <div>
          <b>{DOMAINS.length}</b>
          <span>carpetas</span>
        </div>
        <div>
          <b>{CHUNK_COUNT.toLocaleString('es-CO')}</b>
          <span>fragmentos</span>
        </div>
      </div>

      <Section title="Enlaces por carpeta">
        <div className="bars">
          {linksByDomain.map(({ d, v }) => (
            <button key={d.id} className={`bar${dom === d.id ? ' is-on' : ''}`} onClick={() => setDom(dom === d.id ? null : d.id)}>
              <span className="bar__name">{d.name}</span>
              <span className="bar__track">
                <span style={{ width: `${(v / max) * 100}%`, background: d.color }} />
              </span>
              <span className="bar__v">{v}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title={dom ? `Notas de ${DOMAIN_BY_ID[dom].name}` : 'Notas más enlazadas'}>
        <label className="search">
          <Search size={14} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca una nota" />
        </label>
        <NoteChips ids={list.map((n) => n.id)} />
        {!list.length && <p className="body muted">No hay notas con ese texto.</p>}
      </Section>

      <Section icon={<Database size={13} />} title="De dónde sale">
        <p className="body">
          Las notas viven en Obsidian y Google Drive. El Bibliotecario del cerebro las parte en fragmentos, las convierte en vectores y las guarda en
          Supabase con pgvector. Cuando un agente necesita saber algo, busca los fragmentos más parecidos y responde citándolos. Si no hay nota, no
          inventa.
        </p>
      </Section>
    </Shell>
  )
}

// Aprobar o rechazar lo que el agente propone; si ya se decidió, lo muestra
function Decidir({ run }: { run: Run }) {
  const decidir = useAgentes((s) => s.decidir)
  if (run.decision)
    return (
      <p className={`decidido decidido--${run.decision}`}>
        {run.decision === 'aprobado' ? <Check size={13} /> : <X size={13} />}
        {run.decision === 'aprobado' ? 'Aprobado' : 'Rechazado'}
      </p>
    )
  return (
    <div className="decidir">
      <button className="decidir__si" onClick={() => decidir(run.id, 'aprobado')}>
        <Check size={14} />
        Aprobar
      </button>
      <button className="decidir__no" onClick={() => decidir(run.id, 'rechazado')}>
        Rechazar
      </button>
    </div>
  )
}

const hace = (at: number) => {
  const min = Math.round((Date.now() - at) / 60000)
  return min < 1 ? 'ahora' : min < 60 ? `hace ${min} min` : min < 1440 ? `hace ${Math.round(min / 60)} h` : `hace ${Math.round(min / 1440)} d`
}

function AprobacionesPanel() {
  const runs = useAgentes((s) => s.runs)
  const select = useStore((s) => s.select)
  const home = useStore((s) => s.home)
  const pend = pendientes(runs)
  const hoy0 = new Date(new Date().setHours(0, 0, 0, 0)).getTime()
  const decididas = runs.filter((r) => r.decision && r.at >= hoy0)
  return (
    <Shell onClose={home} tone="#FF5C22">
      <div className="panel__kicker">
        <span className="panel__type">Bandeja</span>
      </div>
      <h2 className="panel__title panel__title--serif">
        {pend.length ? (
          <>
            {pend.length} {pend.length === 1 ? 'decisión' : 'decisiones'} <em>te esperan.</em>
          </>
        ) : (
          <>
            Todo <em>al día.</em>
          </>
        )}
      </h2>
      <p className="panel__lead">Los agentes hacen el trabajo; lo que toca dinero, clientes o la marca lo decide una persona.</p>
      <div className="inbox">
        {pend.map((r) => {
          const m = MEMBER_BY_ID[r.member]
          const area = AREA_BY_ID[m.area]
          return (
            <div key={r.id} className="inbox__item" style={{ ['--c' as string]: area.color }}>
              <button className="inbox__who" onClick={() => select({ kind: 'member', id: m.id })}>
                <span className="list__dot" style={{ background: area.color }} />
                <b>{m.name}</b>
                <span>{area.name}</span>
                <small>{hace(r.at)}</small>
              </button>
              <p className="inbox__ask">{loQuePide(r)}</p>
              <Decidir run={r} />
            </div>
          )
        })}
      </div>
      {decididas.length > 0 && (
        <Section title="Decidido hoy">
          <div className="list">
            {decididas.map((r) => (
              <button key={r.id} className="list__row" onClick={() => select({ kind: 'member', id: r.member })}>
                <span className="list__dot" style={{ background: AREA_BY_ID[MEMBER_BY_ID[r.member].area].color }} />
                <span className="list__main">{MEMBER_BY_ID[r.member].name}</span>
                <span className={`list__meta decidido--${r.decision}`}>{r.decision === 'aprobado' ? 'Aprobado' : 'Rechazado'}</span>
              </button>
            ))}
          </div>
        </Section>
      )}
    </Shell>
  )
}

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']

function GastoPanel() {
  const runs = useAgentes((s) => s.runs)
  const select = useStore((s) => s.select)
  const home = useStore((s) => s.home)
  const g = gasto(runs)
  const maxDia = Math.max(...g.dias.map((d) => d.costo), 1e-9)
  const porArea = AREAS.map((a) => ({ a, v: g.semanaRuns.filter((r) => MEMBER_BY_ID[r.member].area === a.id).reduce((s, r) => s + r.costo, 0) }))
  const maxArea = Math.max(...porArea.map((x) => x.v), 1e-9)
  const porAgente = Object.values(
    g.semanaRuns.reduce<Record<string, { id: string; v: number; n: number }>>((acc, r) => {
      const x = (acc[r.member] ||= { id: r.member, v: 0, n: 0 })
      x.v += r.costo
      x.n++
      return acc
    }, {}),
  )
    .sort((a, b) => b.v - a.v)
    .slice(0, 5)
  return (
    <Shell onClose={home} tone="#FF5C22">
      <div className="panel__kicker">
        <span className="panel__type">Gasto</span>
      </div>
      <h2 className="panel__title panel__title--serif">
        Lo que cuestan <em>tus agentes.</em>
      </h2>
      <p className="panel__lead">{g.ejecucionesSemana} ejecuciones en los últimos 7 días. Cada una queda registrada con sus tokens y su costo.</p>

      <div className="stats stats--gasto">
        <div>
          <b>{usd(g.hoy)}</b>
          <span>hoy</span>
        </div>
        <div>
          <b>{usd(g.semana)}</b>
          <span>esta semana</span>
        </div>
        <div>
          <b>{usd(g.mes)}</b>
          <span>al mes, a este ritmo</span>
        </div>
      </div>

      <Section title="Últimos 7 días">
        <div className="dias">
          {g.dias.map((d, i) => (
            <div key={d.d0} className={`dias__col${i === 6 ? ' is-hoy' : ''}`} title={usd(d.costo)}>
              <span className="dias__bar" style={{ height: `${Math.max(3, (d.costo / maxDia) * 100)}%` }} />
              <span className="dias__lbl">{i === 6 ? 'hoy' : DIAS[new Date(d.d0).getDay()]}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Por área, esta semana">
        <div className="bars bars--gasto">
          {porArea.map(({ a, v }) => (
            <div key={a.id} className="bar">
              <span className="bar__name">{a.name}</span>
              <span className="bar__track">
                <span style={{ width: `${(v / maxArea) * 100}%`, background: a.color }} />
              </span>
              <span className="bar__v">{usd(v)}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Los que más gastan">
        <div className="list">
          {porAgente.map((x) => {
            const m = MEMBER_BY_ID[x.id]
            return (
              <button key={x.id} className="list__row" onClick={() => select({ kind: 'member', id: x.id })}>
                <span className="list__dot" style={{ background: AREA_BY_ID[m.area].color }} />
                <span className="list__main">{m.name}</span>
                <span className="list__meta">
                  {x.n} × · {usd(x.v)}
                </span>
              </button>
            )
          })}
        </div>
      </Section>
      <p className="fine">
        Costo equivalente en la API de Claude, según lo que reporta Claude Code en cada ejecución. Con un plan de Claude no pagas por ejecución: se
        descuenta de tu límite de uso.
      </p>
    </Shell>
  )
}

export function Panels() {
  const sel = useStore((s) => s.sel)
  if (!sel) return null
  switch (sel.kind) {
    case 'brain':
      return <BrainPanel />
    case 'note':
      return <NotePanel id={sel.id} />
    case 'sop':
      return <SopPanel id={sel.id} />
    case 'member':
      return <MemberPanel id={sel.id} />
    case 'tool':
      return <ToolPanel id={sel.id} />
    case 'pillar':
      return <PillarPanel id={sel.id} />
    case 'gasto':
      return <GastoPanel />
    case 'aprobaciones':
      return <AprobacionesPanel />
  }
}
