import { useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Graph } from './graph/Graph'
import { Panels } from './ui/Panels'
import { AnswerCard, DiaCard, Rail, StageControls, TopBar } from './ui/Chrome'
import { useStore } from './store'
import { Consola } from './ui/Consola'
import { useAgentes } from './agentes'
import { Fondo } from './ui/Fondo'
import { Sidebar } from './ui/Sidebar'
import { Escritorio } from './ui/Escritorio'

// ?app=mac cuando corre dentro de la app de escritorio (deja espacio a los botones de la ventana)
const APP = new URLSearchParams(location.search).get('app')

export default function App() {
  const sel = useStore((s) => s.sel)
  const view = useStore((s) => s.view)
  const seccion = useStore((s) => s.seccion)

  useEffect(() => {
    useAgentes.getState().cargar()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState()
      // Atajos de la barra lateral: ⌘1 … ⌘5 (Ctrl en Windows y Linux)
      if ((e.metaKey || e.ctrlKey) && /^[1-5]$/.test(e.key)) {
        e.preventDefault()
        ;[s.home, () => s.setSeccion('agentes'), s.openBrain, () => s.select({ kind: 'gasto' }), () => s.select({ kind: 'aprobaciones' })][Number(e.key) - 1]()
        return
      }
      if (e.key !== 'Escape') return
      if (s.ask) s.clearAsk()
      else if (s.sel?.kind === 'note') s.select({ kind: 'brain' })
      else if (s.sel && s.view === 'pillar' && s.sel.kind !== 'pillar') s.select({ kind: 'pillar', id: s.pillar })
      else if (s.sel && s.seccion === 'agentes') s.select(null)
      else if (s.view !== 'radial' || s.sel) s.home()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`os${APP ? ` os--app os--${APP}` : ''} sec-${seccion} view-${view}${sel ? ' has-panel' : ''}`}>
      <Fondo />
      <Sidebar />
      <div className="os__main app">
        <TopBar />
        <main className="main">
          <div className="panel-slot">
            <AnimatePresence mode="wait">{sel && <Panels key={sel.kind + ('id' in sel ? sel.id : '')} />}</AnimatePresence>
          </div>
          {seccion === 'agentes' ? (
            <div className="stage stage--agentes">
              <Escritorio />
              <DiaCard />
            </div>
          ) : (
            <div className="stage" onClick={() => useStore.getState().sel && view === 'radial' && useStore.getState().select(null)}>
              <Graph />
              <StageControls />
              <div className="hero" aria-hidden={view !== 'radial'}>
                <p className="hero__a">Think human.</p>
                <p className="hero__b">Operate AI.</p>
              </div>
              <AnswerCard />
              <Consola />
              <DiaCard />
            </div>
          )}
          <Rail />
        </main>
      </div>
    </div>
  )
}
