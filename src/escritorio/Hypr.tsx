// Forth OS al estilo de Hyprland: ventanas de vidrio en mosaico sobre el fondo, barra flotante,
// tres espacios de trabajo, un lanzador para pedirle cosas a Forth y notificaciones.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bot, BrainCircuit, CircleDollarSign, Inbox, Maximize2, Network, Play, RotateCw, Search, SquareTerminal, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { AREA_BY_ID, MEMBERS, MEMBER_BY_ID } from '../data/org'
import { gasto, lastRunOf, pendientes, pideAprobacion, resumenDia, usd, useAgentes } from '../agentes'
import { useStore } from '../store'
import { Graph } from '../graph/Graph'
import { Panels, AprobacionesPanel, GastoPanel } from '../ui/Panels'
import { AnswerCard, StageControls } from '../ui/Chrome'
import { TerminalAgente, delDia } from '../ui/Escritorio'
import { Terminal } from './Terminal'
import { ordenar, preguntar } from './forth'
import { mosaico, useVentanas } from './ventanas'
import type { AppId, Caja, Win, Ws } from './ventanas'

const APP = new URLSearchParams(location.search).get('app')
// La lente (filtro SVG en backdrop-filter) solo funciona en Chromium: Chrome, Edge y la app de escritorio
const LENTE = /Chrome\//.test(navigator.userAgent)
const GAP = 14
const MAC = navigator.platform.toLowerCase().includes('mac')
const K = MAC ? '⌘' : 'Ctrl '

const NOMBRE: Record<AppId, string> = { mapa: 'Esquemas', terminal: 'Terminal', gasto: 'Gasto', bandeja: 'Bandeja' }
const ICONO: Record<AppId, ReactNode> = {
  mapa: <Network size={13} />,
  terminal: <SquareTerminal size={13} />,
  gasto: <CircleDollarSign size={13} />,
  bandeja: <Inbox size={13} />,
}

function Mapa() {
  const sel = useStore((s) => s.sel)
  const view = useStore((s) => s.view)
  return (
    <div className={`mapa view-${view}${sel ? ' has-panel' : ''}`}>
      <div className="panel-slot">
        <AnimatePresence mode="wait">{sel && <Panels key={sel.kind + ('id' in sel ? sel.id : '')} />}</AnimatePresence>
      </div>
      <div className="stage" onClick={() => useStore.getState().sel && view === 'radial' && useStore.getState().select(null)}>
        <Graph />
        <StageControls />
        <AnswerCard />
      </div>
    </div>
  )
}

// ——— Una ventana del mosaico
function Tile({ w, caja, i, titulo, icono, clase, color, extra, children }: { w: Win; caja: Caja; i: number; titulo: string; icono: ReactNode; clase: string; color?: string; extra?: ReactNode; children: ReactNode }) {
  const foco = useVentanas((s) => s.foco === w)
  const { enfocar, cerrar } = useVentanas.getState()
  return (
    <motion.section
      className={`tile${foco ? ' is-foco' : ''}`}
      style={{ ['--c' as string]: color }}
      initial={{ opacity: 0, scale: 0.9, left: caja.x, top: caja.y, width: caja.w, height: caja.h }}
      animate={{ opacity: 1, scale: 1, left: caja.x, top: caja.y, width: caja.w, height: caja.h }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 420, damping: 38, mass: 0.9, delay: i * 0.03 }}
      onPointerDown={() => enfocar(w)}
      onMouseEnter={() => enfocar(w)}
    >
      <header className="tile__bar">
        <span className="tile__luces">
          <button className="tile__luz tile__luz--r" onClick={() => cerrar(w)} aria-label={`Cerrar ${titulo}`} title={`Cerrar (${K}Q)`}>
            <X size={8} strokeWidth={3} />
          </button>
          <i className="tile__luz tile__luz--a" />
          <i className="tile__luz tile__luz--v" />
        </span>
        <span className="tile__titulo">
          <span className="tile__ico">{icono}</span>
          {titulo}
        </span>
        <span className="tile__der">
          <code className="tile__clase">{clase}</code>
          {extra}
        </span>
      </header>
      <div className="tile__cuerpo">{children}</div>
    </motion.section>
  )
}

// ——— El espacio de trabajo visible, repartido en mosaico
function Espacio({ size }: { size: { w: number; h: number } }) {
  const ws = useVentanas((s) => s.ws)
  const apps = useVentanas((s) => s.apps)
  const cerrados = useVentanas((s) => s.cerrados)
  const runs = useAgentes((s) => s.runs)
  const dia = useAgentes((s) => s.dia)

  const wins: Win[] = ws === 2 ? delDia(runs, dia).map((r) => `agente:${r.member}` as Win).filter((w) => !cerrados.includes(w.slice(7))) : apps[ws]
  const cajas = mosaico(wins.length, { x: 0, y: 0, w: size.w, h: size.h }, GAP)

  return (
    <motion.div key={ws} className="espacio" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
      <AnimatePresence>
        {wins.map((w, i) => {
          if (w.startsWith('agente:')) {
            const id = w.slice(7)
            const m = MEMBER_BY_ID[id]
            const r = lastRunOf(runs, id)
            if (!r) return null
            const live = r.status === 'corriendo'
            const extra = (
              <>
                <span className={`tile__st${live ? ' is-live' : ''}`}>{live ? '● trabajando' : r.status === 'error' ? 'error' : `${(r.ms / 1000).toFixed(1)} s`}</span>
                <button className="tile__x" onClick={() => useAgentes.getState().lanzar(id)} disabled={live} aria-label={`Ejecutar ${m.name} otra vez`} title="Ejecutar otra vez">
                  <RotateCw size={11} />
                </button>
              </>
            )
            return (
              <Tile key={w} w={w} caja={cajas[i]} i={i} titulo={m.name} icono={<SquareTerminal size={13} />} clase="" color={AREA_BY_ID[m.area].color} extra={extra}>
                <TerminalAgente run={r} i={0} />
              </Tile>
            )
          }
          const id = w as AppId
          return (
            <Tile key={w} w={w} caja={cajas[i]} i={i} titulo={NOMBRE[id]} icono={ICONO[id]} clase={id === 'terminal' ? 'forth · zsh' : `forth-${id}`}>
              {id === 'mapa' ? <Mapa /> : id === 'terminal' ? <Terminal /> : id === 'gasto' ? <GastoPanel /> : <AprobacionesPanel />}
            </Tile>
          )
        })}
      </AnimatePresence>
      {!wins.length && (
        <div className="vacio">
          <p>{ws === 2 ? 'Ningún agente trabajando en este espacio.' : 'Espacio vacío.'}</p>
          <p>
            <kbd>{K}Espacio</kbd> abre el lanzador{ws === 2 ? ' · «arranca el día» pone a trabajar a seis departamentos' : ''}
          </p>
        </div>
      )}
    </motion.div>
  )
}

// ——— Barra flotante (tipo waybar)
function Reloj() {
  const [t, setT] = useState(new Date())
  useEffect(() => {
    const i = setInterval(() => setT(new Date()), 10_000)
    return () => clearInterval(i)
  }, [])
  const f = (o: Intl.DateTimeFormatOptions) => t.toLocaleDateString('es-CO', o).replace(/\./g, '')
  return (
    <span className="wbar__reloj">
      <b>{t.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: false })}</b> {f({ weekday: 'short' })} {t.getDate()} {f({ month: 'short' })}
    </span>
  )
}

function Barra() {
  const ws = useVentanas((s) => s.ws)
  const foco = useVentanas((s) => s.foco)
  const { irA, setLanzador, abrir } = useVentanas.getState()
  const runs = useAgentes((s) => s.runs)
  const dia = useAgentes((s) => s.dia)
  const [claude, setClaude] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    fetch('/api/estado')
      .then((r) => r.json())
      .then((e) => setClaude(e.demo ? 'demo' : e.claude))
      .catch(() => setClaude(null))
  }, [])
  const g = gasto(runs)
  const busy = runs.filter((r) => r.status === 'corriendo').length
  const nPend = pendientes(runs).length
  const r = dia && resumenDia(runs, dia)
  const trabajando = !!r && !r.terminado
  const titulo = ws === 2 ? 'Agentes' : foco?.startsWith('agente:') ? MEMBER_BY_ID[foco.slice(7)].name : foco ? NOMBRE[foco as AppId] : 'Forth OS'

  return (
    <nav className="wbar">
      <div className="wbar__grupo">
        <button className="wbar__logo" onClick={() => setLanzador(true)} title={`Lanzador (${K}Espacio)`}>
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
            <path d="M10.6 1.4 1.8 4.7l3.6 1.6 1.6 3.6z" fill="#FF5C22" stroke="#FF5C22" strokeWidth="1.3" strokeLinejoin="round" />
          </svg>
          forth
        </button>
        <span className="wbar__titulo">{titulo}</span>
      </div>
      <div className="wbar__grupo wbar__grupo--der">
        <button
          className={`wbar__mod wbar__arrancar${trabajando ? ' is-busy' : ''}`}
          disabled={trabajando}
          onClick={() => {
            useAgentes.getState().lanzarDia()
            irA(2)
          }}
        >
          <Play size={12} /> {trabajando ? `trabajando ${r.listos}/${r.total}` : 'arrancar el día'}
        </button>
        <span className={`wbar__mod${busy ? ' is-activo' : ''}`} title="Agentes trabajando ahora">
          <i className="wbar__punto" /> {busy}/{MEMBERS.filter((m) => m.kind === 'agent').length} agentes
        </span>
        <button className="wbar__mod" onClick={() => abrir('gasto')} title="Gasto de hoy">
          <CircleDollarSign size={12} /> {usd(g.hoy)}
        </button>
        <button className={`wbar__mod${nPend ? ' is-alerta' : ''}`} onClick={() => abrir('bandeja')} title="Bandeja de aprobación">
          <Inbox size={12} /> {nPend}
        </button>
        <span className="wbar__mod" title="Claude Code en este computador">
          <i className={`wbar__punto ${claude ? 'is-ok' : claude === null ? 'is-mal' : ''}`} /> {claude === 'demo' ? 'forth demo' : claude ? `claude ${claude}` : claude === null ? 'modo demo' : 'claude…'}
        </span>
        <Reloj />
        {!APP && (
          <button
            className="wbar__mod"
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}
            title="Pantalla completa"
            aria-label="Pantalla completa"
          >
            <Maximize2 size={13} />
          </button>
        )}
        {APP && (
          <button className="wbar__salir" onClick={() => window.close()} aria-label="Cerrar Forth OS" title="Cerrar Forth OS">
            <X size={12} />
          </button>
        )}
      </div>
    </nav>
  )
}

// ——— Barra lateral: las apps del sistema
function Lateral() {
  const ws = useVentanas((s) => s.ws)
  const foco = useVentanas((s) => s.foco)
  const runs = useAgentes((s) => s.runs)
  const { abrir, irA, setLanzador } = useVentanas.getState()
  const busy = runs.filter((r) => r.status === 'corriendo').length
  const nPend = pendientes(runs).length
  const activa = ws === 2 ? 'agentes' : foco && !foco.startsWith('agente:') ? foco : null
  const items: { id: string; t: string; ico: ReactNode; f: () => void; badge?: number; vivo?: boolean }[] = [
    { id: 'mapa', t: 'Esquemas', ico: <Network size={20} />, f: () => abrir('mapa') },
    { id: 'terminal', t: 'Terminal', ico: <SquareTerminal size={20} />, f: () => abrir('terminal') },
    { id: 'agentes', t: 'Agentes', ico: <Bot size={20} />, f: () => irA(2), vivo: busy > 0 },
    { id: 'gasto', t: 'Gasto', ico: <CircleDollarSign size={20} />, f: () => abrir('gasto') },
    { id: 'bandeja', t: 'Bandeja', ico: <Inbox size={20} />, f: () => abrir('bandeja'), badge: nPend },
    { id: 'cerebro', t: 'Cerebro', ico: <BrainCircuit size={20} />, f: () => (abrir('mapa'), useStore.getState().openBrain()) },
  ]
  return (
    <aside className="lateral vidrio">
      <button className="lateral__logo" onClick={() => setLanzador(true)} title={`Forth (${K}Espacio)`}>
        <svg viewBox="0 0 12 12" width="20" height="20" aria-hidden="true">
          <path d="M10.6 1.4 1.8 4.7l3.6 1.6 1.6 3.6z" fill="#fff" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      </button>
      <span className="lateral__sep" />
      {items.map((it) => (
        <button key={it.id} className={`lateral__app${activa === it.id ? ' is-on' : ''}${it.vivo ? ' is-vivo' : ''}`} onClick={it.f} aria-label={it.t}>
          {it.ico}
          {!!it.badge && <b className="lateral__badge">{it.badge}</b>}
          <span className="lateral__tip">{it.t}</span>
        </button>
      ))}
      <span className="lateral__sep" />
      <button className="lateral__app" onClick={() => setLanzador(true)} aria-label="Buscar">
        <Search size={19} />
        <span className="lateral__tip">Pídele algo a Forth</span>
      </button>
    </aside>
  )
}

// ——— Lanzador (tipo rofi): abre apps, corre agentes o le pregunta a Forth
type Opcion = { t: string; sub: string; ico: ReactNode; f: () => void }

function Lanzador() {
  const abierto = useVentanas((s) => s.lanzador)
  const { setLanzador, abrir, irA, verAgente } = useVentanas.getState()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [resp, setResp] = useState<{ q: string; a: string; pensando: boolean } | null>(null)
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (abierto) {
      setQ('')
      setSel(0)
      setTimeout(() => campo.current?.focus(), 30)
    }
  }, [abierto])

  const cerrar = () => setLanzador(false)
  const todas: Opcion[] = [
    { t: 'Arrancar el día', sub: 'seis departamentos a la vez', ico: <Play size={15} />, f: () => (useAgentes.getState().lanzarDia(), irA(2), cerrar()) },
    { t: 'Mapa', sub: 'la empresa y sus agentes', ico: <Network size={15} />, f: () => (abrir('mapa'), cerrar()) },
    { t: 'Terminal', sub: 'forth · órdenes y preguntas', ico: <SquareTerminal size={15} />, f: () => (abrir('terminal'), cerrar()) },
    { t: 'Cerebro', sub: 'notas de la empresa', ico: <BrainCircuit size={15} />, f: () => (abrir('mapa'), useStore.getState().openBrain(), cerrar()) },
    { t: 'Gasto', sub: 'lo que cuestan los agentes', ico: <CircleDollarSign size={15} />, f: () => (abrir('gasto'), cerrar()) },
    { t: 'Bandeja', sub: 'decisiones pendientes', ico: <Inbox size={15} />, f: () => (abrir('bandeja'), cerrar()) },
    ...MEMBERS.filter((m) => m.kind === 'agent').map((m) => ({
      t: `Correr ${m.name}`,
      sub: `${AREA_BY_ID[m.area].name.toLowerCase()} · ${m.sop.name.toLowerCase()}`,
      ico: <span className="lz__dot" style={{ background: AREA_BY_ID[m.area].color }} />,
      f: () => (useAgentes.getState().lanzar(m.id), verAgente(m.id), cerrar()),
    })),
  ]
  const n = q.trim().toLowerCase()
  const opciones = (n ? todas.filter((o) => (o.t + ' ' + o.sub).toLowerCase().includes(n)) : todas.slice(0, 6)).slice(0, 7)
  const conPregunta = n.length > 0

  const enviar = async () => {
    if (opciones[sel] && sel < opciones.length) return opciones[sel].f()
    const t = q.trim()
    if (!t) return
    const hecho = ordenar(t)
    if (hecho) {
      useVentanas.getState().notificar({ titulo: 'Forth', texto: hecho })
      return cerrar()
    }
    setResp({ q: t, a: '', pensando: true })
    setQ('')
    await preguntar(t, (a) => setResp({ q: t, a, pensando: true }))
    setResp((r) => r && { ...r, pensando: false })
  }

  // Abajo de las opciones: «Preguntarle a Forth» con lo escrito
  const total = opciones.length + (conPregunta ? 1 : 0)

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div className="lz__fondo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && cerrar()}>
          <motion.div className="lz" initial={{ opacity: 0, y: -14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ type: 'spring', stiffness: 500, damping: 36 }}>
            <form
              className="lz__campo"
              onSubmit={(e) => {
                e.preventDefault()
                enviar()
              }}
            >
              <Search size={16} />
              <input
                ref={campo}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setSel(0)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') (e.preventDefault(), setSel((s) => Math.min(total - 1, s + 1)))
                  if (e.key === 'ArrowUp') (e.preventDefault(), setSel((s) => Math.max(0, s - 1)))
                  if (e.key === 'Escape') cerrar()
                }}
                placeholder="Pídele algo a Forth, abre una app o corre un agente…"
                aria-label="Lanzador"
              />
              <kbd>enter</kbd>
            </form>
            <div className="lz__lista">
              {opciones.map((o, i) => (
                <button key={o.t} className={`lz__op${sel === i ? ' is-sel' : ''}`} onMouseEnter={() => setSel(i)} onClick={o.f}>
                  <span className="lz__ico">{o.ico}</span>
                  <b>{o.t}</b>
                  <span>{o.sub}</span>
                </button>
              ))}
              {conPregunta && (
                <button className={`lz__op lz__op--forth${sel >= opciones.length ? ' is-sel' : ''}`} onMouseEnter={() => setSel(opciones.length)} onClick={() => (setSel(opciones.length), enviar())}>
                  <span className="lz__ico">✦</span>
                  <b>Preguntarle a Forth</b>
                  <span>«{q.trim()}» · claude -p con tu plan</span>
                </button>
              )}
            </div>
            {resp && (
              <div className="lz__resp">
                <p className="lz__yo">› {resp.q}</p>
                <p className="lz__forth">
                  <b>forth</b> {resp.a}
                  {resp.pensando && <i className="fterm__caret" />}
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ——— Notificaciones (tipo mako), arriba a la derecha
function Notis() {
  const notis = useVentanas((s) => s.notis)
  const quitar = useVentanas((s) => s.quitarNoti)
  return (
    <div className="notis">
      <AnimatePresence>
        {notis.map((n) => (
          <motion.div key={n.id} layout className="noti" style={{ ['--c' as string]: n.color ?? '#33CCFF' }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ type: 'spring', stiffness: 420, damping: 34 }}>
            <button className="noti__x" onClick={() => quitar(n.id)} aria-label="Cerrar">
              <X size={12} />
            </button>
            <b>{n.titulo}</b>
            <p>{n.texto}</p>
            {n.accion && (
              <button
                className="noti__accion"
                onClick={() => {
                  n.accion!.f()
                  quitar(n.id)
                }}
              >
                {n.accion.t}
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

// Avisos: cuando termina el día y cuando un agente pide aprobación
function useAvisos() {
  const runs = useAgentes((s) => s.runs)
  const dia = useAgentes((s) => s.dia)
  const vistos = useRef(new Set<string>())
  const diaAvisado = useRef<number | null>(null)
  const listo = useRef(false)
  useEffect(() => {
    const { notificar, abrir } = useVentanas.getState()
    if (!listo.current) {
      // Lo que ya venía cargado no avisa
      if (runs.length) {
        runs.forEach((r) => r.status !== 'corriendo' && vistos.current.add(r.id))
        listo.current = true
      }
      return
    }
    for (const r of runs) {
      if (r.status === 'corriendo' || vistos.current.has(r.id)) continue
      vistos.current.add(r.id)
      // Los del día que se arrancó van juntos en el aviso del día
      const delDiaActual = dia && dia.ids.includes(r.member) && r.at >= dia.t0 - 1000
      if (pideAprobacion(r) && !r.decision && !delDiaActual) {
        const m = MEMBER_BY_ID[r.member]
        notificar({ titulo: `⚑ ${m.name} pide aprobación`, texto: (r.text.match(/Necesito aprobaci[oó]n:\s*([^\n]+)/i)?.[1] ?? '').replace(/\*\*/g, '').slice(0, 120), color: AREA_BY_ID[m.area].color, accion: { t: 'Abrir bandeja', f: () => abrir('bandeja') } })
      }
    }
    const rd = dia && resumenDia(runs, dia)
    if (rd?.terminado && dia && diaAvisado.current !== dia.t0) {
      diaAvisado.current = dia.t0
      notificar({ titulo: 'Día arrancado', texto: `${rd.total} departamentos trabajaron en ${rd.segundos.toFixed(0)} s por ${usd(rd.costo)}. ${rd.aprobaciones} esperan tu aprobación.`, color: '#FF5C22', accion: { t: 'Revisar', f: () => abrir('bandeja') } })
    }
  }, [runs, dia])
}

export function Hypr() {
  const ws = useVentanas((s) => s.ws)
  const escenario = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useAvisos()
  // En la app la ventana es transparente: el fondo es el escritorio de quien la usa
  useEffect(() => {
    if (APP) document.body.style.background = '#1a1410'
  }, [])

  useLayoutEffect(() => {
    const el = escenario.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Lo que antes abría un panel ahora abre su ventana; una ficha se ve en el mapa
  useEffect(
    () =>
      useStore.subscribe((s, prev) => {
        if (s.sel === prev.sel || !s.sel) return
        const { abrir } = useVentanas.getState()
        if (s.sel.kind === 'gasto' || s.sel.kind === 'aprobaciones') {
          abrir(s.sel.kind === 'gasto' ? 'gasto' : 'bandeja')
          useStore.setState({ sel: prev.sel?.kind === 'gasto' || prev.sel?.kind === 'aprobaciones' ? null : prev.sel })
        } else abrir('mapa')
      }),
    [],
  )

  // Atajos: ⌘/Ctrl + Espacio lanzador · 1, 2, 3 espacios · Q cierra la ventana con foco
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const v = useVentanas.getState()
      if (e.key === 'Escape' && v.lanzador) return v.setLanzador(false)
      if (!(e.metaKey || e.ctrlKey)) return
      if (e.code === 'Space' || e.key === 'k') {
        e.preventDefault()
        v.setLanzador(!v.lanzador)
      } else if (/^[1-3]$/.test(e.key)) {
        e.preventDefault()
        v.irA(Number(e.key) as Ws)
      } else if (e.key.toLowerCase() === 'q' && v.foco) {
        e.preventDefault()
        v.cerrar(v.foco)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <div className={`hypr${LENTE ? ' hypr--lente' : ''}${APP ? ` hypr--app hypr--${APP}` : ''}`}>
      {/* Lente del vidrio líquido: deforma un poco lo que se ve detrás, como el vidrio de verdad */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="lente" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="ruido" />
          <feGaussianBlur in="ruido" stdDeviation="2" result="suave" />
          <feDisplacementMap in="SourceGraphic" in2="suave" scale="38" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="hypr__fondo" />
      <Barra />
      <Lateral />
      <div className="hypr__escenario" ref={escenario}>
        {size.w > 0 && <AnimatePresence mode="popLayout" initial={false}>{<Espacio key={ws} size={size} />}</AnimatePresence>}
      </div>
      <Notis />
      <Lanzador />
    </div>
  )
}
