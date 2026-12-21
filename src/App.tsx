import { useEffect } from 'react'
import { useStore } from './store'
import { useAgentes } from './agentes'
import { Hypr } from './escritorio/Hypr'
import './escritorio/hypr.css'

export default function App() {
  useEffect(() => {
    useAgentes.getState().cargar()
  }, [])

  // Escape cierra lo último que se abrió en el mapa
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

  return <Hypr />
}
