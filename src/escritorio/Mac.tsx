// Forth OS como un escritorio: foto de fondo, barra de menú, íconos, ventanas, dock y Forth, el asistente.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, BrainCircuit, CircleDollarSign, Folder, Inbox, Layers, LayoutGrid, Mic, Network, Orbit, Play, Trash, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { AREAS } from '../data/org'
import type { AreaId } from '../data/org'
import { gasto, pendientes, resumenDia, usd, useAgentes } from '../agentes'
import { useStore } from '../store'
import { Graph } from '../graph/Graph'
import { Panels, AprobacionesPanel, GastoPanel } from '../ui/Panels'
import { AnswerCard, DiaCard, StageControls } from '../ui/Chrome'
import { Escritorio } from '../ui/Escritorio'
import { Terminal } from './Terminal'
import { Ventana } from './Ventana'
import { Espacial } from './Espacial'
import { ordenar, preguntar } from './forth'
import { arriba, useVentanas } from './ventanas'
import type { AppId } from './ventanas'

const APP = new URLSearchParams(location.search).get('app')

// ——— Las apps
const TITULO: Record<AppId, string> = {
  mapa: 'Mapa · Forth OS',
  agentes: 'Agentes · en vivo',
  terminal: 'Terminal · Forth Agent',
  gasto: 'Gasto',
  bandeja: 'Bandeja de aprobación',
}
const OSCURA: Record<AppId, boolean> = { mapa: true, agentes: true, terminal: true, gasto: false, bandeja: false }

function TerminalIcono() {
  return <span className="ico__prompt">&gt;_</span>
}

const ICONO: Record<AppId, { i: ReactNode; c: string; nombre: string }> = {
  mapa: { i: <Network />, c: '#3A38FF', nombre: 'Mapa' },
  agentes: { i: <LayoutGrid />, c: '#16A34A', nombre: 'Agentes' },
  terminal: { i: <TerminalIcono />, c: '#000', nombre: 'Terminal' },
  gasto: { i: <CircleDollarSign />, c: '#D97706', nombre: 'Gasto' },
  bandeja: { i: <Inbox />, c: '#FF5C22', nombre: 'Bandeja' },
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

function Contenido({ id }: { id: AppId }) {
  if (id === 'mapa') return <Mapa />
  if (id === 'agentes')
    return (
      <div className="agentes-win">
        <Escritorio />
        <DiaCard />
      </div>
    )
  if (id === 'terminal') return <Terminal />
  if (id === 'gasto') return <GastoPanel />
  return <AprobacionesPanel />
}

// ——— Barra de menú
function Reloj() {
  const [t, setT] = useState(new Date())
  useEffect(() => {
    const i = setInterval(() => setT(new Date()), 15_000)
    return () => clearInterval(i)
  }, [])
  const f = (o: Intl.DateTimeFormatOptions) => t.toLocaleDateString('es-CO', o).replace(/\./g, '')
  const sem = f({ weekday: 'short' })
  const dia = `${sem[0].toUpperCase()}${sem.slice(1)} ${t.getDate()} ${f({ month: 'short' })}`
  const hora = t.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })
  return (
    <span className="menu__reloj">
      {dia} {hora}
    </span>
  )
}

type Item = { t: string; k?: string; f: () => void } | '-'

function Menu({ nombre, items, abierto, abrir }: { nombre: string; items: Item[]; abierto: boolean; abrir: (n: string | null) => void }) {
  return (
    <div className="menu__grupo">
      <button className={`menu__btn${abierto ? ' is-on' : ''}`} onClick={() => abrir(abierto ? null : nombre)} onMouseEnter={(e) => e.currentTarget.parentElement?.parentElement?.dataset.abierto && abrir(nombre)}>
        {nombre}
      </button>
      {abierto && (
        <div className="menu__lista">
          {items.map((it, i) =>
            it === '-' ? (
              <hr key={i} />
            ) : (
              <button
                key={i}
                className="menu__item"
                onClick={() => {
                  abrir(null)
                  it.f()
                }}
              >
                <span>{it.t}</span>
                {it.k && <kbd>{it.k}</kbd>}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}

const MAC = navigator.platform.toLowerCase().includes('mac')
const K = MAC ? '⌘' : 'Ctrl+'

function BarraMenu() {
  const ventanas = useVentanas((s) => s.ventanas)
  const { abrir, cerrar, setEspacial } = useVentanas.getState()
  const runs = useAgentes((s) => s.runs)
  const [menu, setMenu] = useState<string | null>(null)
  const [claude, setClaude] = useState<string | null | undefined>(undefined)
  const foco = arriba(ventanas)
  const g = gasto(runs)

  useEffect(() => {
    fetch('/api/estado')
      .then((r) => r.json())
      .then((e) => setClaude(e.claude))
      .catch(() => setClaude(null))
  }, [])
  useEffect(() => {
    if (!menu) return
    const off = (e: MouseEvent) => !(e.target as HTMLElement).closest('.menu__grupo') && setMenu(null)
    window.addEventListener('mousedown', off)
    return () => window.removeEventListener('mousedown', off)
  }, [menu])

  const s = useStore.getState()
  const menus: [string, Item[]][] = [
    ['Archivo', [{ t: 'Arrancar el día', k: `${K}R`, f: () => (useAgentes.getState().lanzarDia(), abrir('agentes')) }, '-', { t: 'Nueva terminal', k: `${K}T`, f: () => abrir('terminal') }, { t: 'Cerrar ventana', k: `${K}W`, f: () => foco && cerrar(foco) }]],
    ['Editar', [{ t: 'Buscar en el cerebro', k: '/', f: () => (abrir('mapa'), s.openBrain()) }]],
    ['Ver', [{ t: 'Vista espacial', k: `${K}E`, f: () => setEspacial(true) }, { t: 'Mapa de la empresa', k: `${K}1`, f: () => (abrir('mapa'), s.home()) }, { t: 'Cerebro', k: `${K}3`, f: () => (abrir('mapa'), s.openBrain()) }]],
    ['Apps', (Object.keys(TITULO) as AppId[]).map((id, i) => ({ t: ICONO[id].nombre, k: `${K}${i + 1}`, f: () => abrir(id) }))],
    ['Ventana', [{ t: 'Cerrar todas', f: () => ventanas.forEach((v) => cerrar(v.id)) }, '-', ...ventanas.map((v) => ({ t: TITULO[v.id], f: () => abrir(v.id) }))]],
    ['Ayuda', [{ t: 'Cada agente es un claude -p con tu plan', f: () => abrir('terminal') }]],
  ]

  return (
    <nav className="menu" data-abierto={menu ?? undefined}>
      <span className="menu__logo" aria-hidden="true">
        <Layers size={15} />
      </span>
      <b className="menu__app">{foco ? TITULO[foco] : 'Forth OS'}</b>
      {menus.map(([n, items]) => (
        <Menu key={n} nombre={n} items={items} abierto={menu === n} abrir={setMenu} />
      ))}
      <span className="menu__arrastre" />
      <button className="menu__estado" onClick={() => abrir('terminal')} title="Claude Code en este computador">
        <i className={claude ? 'is-ok' : claude === null ? 'is-mal' : ''} />
        {claude ? `Claude Code ${claude}` : claude === null ? 'Sin Claude Code' : 'Claude Code…'}
      </button>
      <button className="menu__gasto" onClick={() => abrir('gasto')} title="Gasto de hoy">
        Hoy {usd(g.hoy)}
      </button>
      <Reloj />
    </nav>
  )
}

// ——— Íconos del escritorio
function Icono({ i, c, nombre, oscuro, onOpen }: { i: ReactNode; c: string; nombre: string; oscuro?: boolean; onOpen: () => void }) {
  return (
    <button className="ico" onDoubleClick={onOpen} onClick={(e) => e.detail === 1 && window.matchMedia('(pointer: coarse)').matches && onOpen()} title={`Abrir ${nombre} (doble clic)`}>
      <span className={`ico__img${oscuro ? ' ico__img--oscuro' : ''}`} style={{ ['--c' as string]: c }}>
        {i}
      </span>
      <span className="ico__nombre">{nombre}</span>
    </button>
  )
}

function Iconos() {
  const { abrir } = useVentanas.getState()
  const area = (id: AreaId) => {
    abrir('mapa')
    useStore.getState().openPillar(id)
  }
  return (
    <>
      <div className="iconos iconos--izq">
        <Icono i={<Layers />} c="#111" nombre="Forth OS" onOpen={() => (abrir('mapa'), useStore.getState().home())} />
      </div>
      <div className="iconos">
        {(Object.keys(ICONO) as AppId[]).map((id) => (
          <Icono key={id} {...ICONO[id]} oscuro={id === 'terminal'} onOpen={() => abrir(id)} />
        ))}
        <Icono i={<BrainCircuit />} c="#7C3AED" nombre="Cerebro" onOpen={() => (abrir('mapa'), useStore.getState().openBrain())} />
        {AREAS.map((a) => (
          <Icono key={a.id} i={<Folder />} c={a.color} nombre={a.name} onOpen={() => area(a.id)} />
        ))}
      </div>
      <div className="iconos iconos--papelera">
        <Icono i={<Trash />} c="#6B7280" nombre="Papelera" onOpen={() => {}} />
      </div>
    </>
  )
}

// ——— Dock
function Dock() {
  const ventanas = useVentanas((s) => s.ventanas)
  const espacial = useVentanas((s) => s.espacial)
  const { abrir, setEspacial } = useVentanas.getState()
  const runs = useAgentes((s) => s.runs)
  const dia = useAgentes((s) => s.dia)
  const r = dia && resumenDia(runs, dia)
  const busy = !!r && !r.terminado
  const nPend = pendientes(runs).length
  const item = (id: AppId) => (
    <button key={id} className="dock__item" onClick={() => abrir(id)} title={ICONO[id].nombre}>
      <span className={`ico__img${id === 'terminal' ? ' ico__img--oscuro' : ''}`} style={{ ['--c' as string]: ICONO[id].c }}>
        {ICONO[id].i}
      </span>
      {id === 'bandeja' && nPend > 0 && <b className="dock__globo">{nPend}</b>}
      {ventanas.some((v) => v.id === id) && <i className="dock__punto" />}
      <span className="dock__tip">{ICONO[id].nombre}</span>
    </button>
  )
  return (
    <div className="dock">
      <button className="dock__item" onClick={() => (abrir('mapa'), useStore.getState().home())} title="Forth OS">
        <span className="ico__img ico__img--forth">
          <svg viewBox="0 0 12 12" width="22" height="22" aria-hidden="true">
            <path d="M10.6 1.4 1.8 4.7l3.6 1.6 1.6 3.6z" fill="#fff" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="dock__tip">Forth OS</span>
      </button>
      {(['mapa', 'agentes', 'terminal', 'gasto', 'bandeja'] as AppId[]).map(item)}
      <span className="dock__sep" />
      <button
        className={`dock__item dock__arrancar${busy ? ' is-busy' : ''}`}
        disabled={busy}
        onClick={() => {
          useAgentes.getState().lanzarDia()
          abrir('agentes')
        }}
      >
        <span className="ico__img">
          <Play />
        </span>
        <span className="dock__tip">{busy ? `Trabajando ${r.listos}/${r.total}` : 'Arrancar el día'}</span>
        {busy && <b className="dock__globo dock__globo--n">{r.listos}/{r.total}</b>}
      </button>
      <button className={`dock__item${espacial ? ' is-on' : ''}`} onClick={() => setEspacial(!espacial)}>
        <span className="ico__img" style={{ ['--c' as string]: '#0EA5E9' }}>
          <Orbit />
        </span>
        <span className="dock__tip">Vista espacial</span>
      </button>
    </div>
  )
}

// ——— Forth: el orbe, la barra para pedirle cosas y las burbujas
function Asistente() {
  const [q, setQ] = useState('')
  const [yo, setYo] = useState('')
  const [dice, setDice] = useState('')
  const [pensando, setPensando] = useState(false)
  const [visible, setVisible] = useState(false)
  const campo = useRef<HTMLInputElement>(null)
  const ocultar = useRef<number>(0)
  const busy = useAgentes((s) => s.runs.some((r) => r.status === 'corriendo'))

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault()
        campo.current?.focus()
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const enviar = async (t: string) => {
    if (!t.trim() || pensando) return
    clearTimeout(ocultar.current)
    setQ('')
    setYo(t)
    setVisible(true)
    const hecho = ordenar(t)
    if (hecho) setDice(hecho)
    else {
      setDice('')
      setPensando(true)
      await preguntar(t, setDice)
      setPensando(false)
    }
    ocultar.current = window.setTimeout(() => setVisible(false), 14_000)
  }

  return (
    <>
      <AnimatePresence>
        {visible && (
          <motion.div className="burbujas" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <p className="burbuja">
              <b>TÚ:</b> {yo}
            </p>
            <p className="burbuja burbuja--forth">
              <b>FORTH:</b> {dice || <i className="burbuja__puntos" />}
              <button onClick={() => setVisible(false)} aria-label="Cerrar">
                <X size={12} />
              </button>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      <form
        className="pedir"
        onSubmit={(e) => {
          e.preventDefault()
          enviar(q)
        }}
      >
        <input ref={campo} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pídele algo a Forth…  «arranca el día», «¿cómo vamos en ventas?»" aria-label="Pídele algo a Forth" />
        <span className="pedir__fila">
          <i className="pedir__ok" />
          <span className="pedir__chip">Claude Code · tu plan</span>
          <span className="pedir__esp" />
          <Mic size={15} className="pedir__mic" />
          <button type="submit" className="pedir__ir" aria-label="Enviar" disabled={!q.trim()}>
            <ArrowUp size={15} />
          </button>
        </span>
      </form>
      <button className={`orbe${pensando || busy ? ' is-pensando' : ''}`} onClick={() => campo.current?.focus()} aria-label="Forth, tu asistente">
        <span className="orbe__bola" />
        <span className="orbe__nombre">FORTH</span>
      </button>
    </>
  )
}

export function Mac() {
  const ventanas = useVentanas((s) => s.ventanas)
  const espacial = useVentanas((s) => s.espacial)
  const foco = arriba(ventanas)

  // Arranca con el mapa y la terminal abiertos
  useEffect(() => {
    const { abrir, ventanas } = useVentanas.getState()
    if (ventanas.length) return
    abrir('mapa')
    abrir('terminal')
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

  // Atajos: ⌘1…⌘5 abren las apps, ⌘E la vista espacial, ⌘W cierra
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const v = useVentanas.getState()
      if (!(e.metaKey || e.ctrlKey)) {
        if (e.key === 'Escape' && v.espacial) v.setEspacial(false)
        return
      }
      const ids = Object.keys(TITULO) as AppId[]
      if (/^[1-5]$/.test(e.key)) {
        e.preventDefault()
        v.abrir(ids[Number(e.key) - 1])
      } else if (e.key.toLowerCase() === 'e') {
        e.preventDefault()
        v.setEspacial(!v.espacial)
      } else if (e.key.toLowerCase() === 'w' && arriba(v.ventanas)) {
        e.preventDefault()
        v.cerrar(arriba(v.ventanas)!)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <div className={`mac${APP ? ` mac--app mac--${APP}` : ''}${espacial ? ' is-espacial' : ''}`}>
      <div className="mac__fondo" />
      <BarraMenu />
      <Iconos />
      <div className="mac__ventanas">
        <AnimatePresence>
          {ventanas.map((v) => (
            <Ventana key={v.id} v={v} titulo={TITULO[v.id]} oscura={OSCURA[v.id]} foco={v.id === foco}>
              <Contenido id={v.id} />
            </Ventana>
          ))}
        </AnimatePresence>
      </div>
      <AnimatePresence>{espacial && <Espacial />}</AnimatePresence>
      <Asistente />
      <Dock />
    </div>
  )
}
