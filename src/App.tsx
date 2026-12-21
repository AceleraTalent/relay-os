import { useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Graph } from './graph/Graph'
import { Panels } from './ui/Panels'
import { AnswerCard, DiaCard, Rail, StageControls, TopBar } from './ui/Chrome'
import { useStore } from './store'
import { Consola } from './ui/Consola'
import { useAgentes } from './agentes'

export default function App() {
  const sel = useStore((s) => s.sel)
  const view = useStore((s) => s.view)

  useEffect(() => {
    useAgentes.getState().cargar()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const s = useStore.getState()
      if (s.ask) s.clearAsk()
      else if (s.sel?.kind === 'note') s.select({ kind: 'brain' })
      else if (s.sel && s.view === 'pillar' && s.sel.kind !== 'pillar') s.select({ kind: 'pillar', id: s.pillar })
      else if (s.view !== 'radial' || s.sel) s.home()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`app view-${view}${sel ? ' has-panel' : ''}`}>
      <TopBar />
      <main className="main">
        <div className="panel-slot">
          <AnimatePresence mode="wait">{sel && <Panels key={sel.kind + ('id' in sel ? sel.id : '')} />}</AnimatePresence>
        </div>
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
        <Rail />
      </main>
    </div>
  )
}
