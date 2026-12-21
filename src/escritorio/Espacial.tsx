// Vista espacial: cada agente es una ventanita en una esfera que gira. Se arrastra para girarla; clic abre su ficha.
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { LayoutGrid, RotateCw, X } from 'lucide-react'
import { AREA_BY_ID, MEMBERS } from '../data/org'
import { lastRunOf, pideAprobacion, usd, useAgentes } from '../agentes'
import { useStore } from '../store'
import { useVentanas } from './ventanas'

const AGENTES = MEMBERS.filter((m) => m.kind === 'agent')

// Puntos repartidos parejo sobre una esfera (espiral de Fibonacci), como ángulos
const PUNTOS = AGENTES.map((_, i) => {
  const n = AGENTES.length
  const y = 1 - ((i + 0.5) / n) * 2
  const lat = Math.asin(y) * (180 / Math.PI) * 0.82
  const lon = (i * 137.508) % 360
  return { lat, lon }
})

const resultado = (t: string) => (t.match(/\*\*Resultado:\*\*\s*([^\n]+)/)?.[1] ?? t.split('\n')[0] ?? '').replace(/\*\*/g, '')

export function Espacial() {
  const runs = useAgentes((s) => s.runs)
  const { setEspacial, abrir } = useVentanas.getState()
  const [giro, setGiro] = useState({ x: -8, y: 0 })
  const [auto, setAuto] = useState(true)
  const arrastre = useRef<{ x: number; y: number; gx: number; gy: number; movio: boolean } | null>(null)

  // Gira sola despacio mientras no la tocan
  useEffect(() => {
    if (!auto) return
    let raf = 0
    let t0 = performance.now()
    const paso = (t: number) => {
      const dt = t - t0
      t0 = t
      setGiro((g) => ({ ...g, y: g.y + dt * 0.006 }))
      raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [auto])

  const abajo = (e: React.PointerEvent) => {
    arrastre.current = { x: e.clientX, y: e.clientY, gx: giro.x, gy: giro.y, movio: false }
    setAuto(false)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const mover = (e: React.PointerEvent) => {
    const a = arrastre.current
    if (!a) return
    const dx = e.clientX - a.x
    const dy = e.clientY - a.y
    if (Math.abs(dx) + Math.abs(dy) > 4) a.movio = true
    setGiro({ x: Math.max(-50, Math.min(50, a.gx - dy * 0.25)), y: a.gy + dx * 0.3 })
  }
  const arriba = () => {
    setTimeout(() => (arrastre.current = null))
  }

  const abrirAgente = (id: string) => {
    if (arrastre.current?.movio) return
    setEspacial(false)
    abrir('mapa')
    useStore.getState().select({ kind: 'member', id })
  }

  const R = Math.min(window.innerWidth, window.innerHeight) * 0.37
  const corriendo = runs.filter((r) => r.status === 'corriendo').length

  return (
    <motion.div className="espacial" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <div className="espacial__barra">
        <button className="espacial__salir" onClick={() => setEspacial(false)}>
          <X size={15} /> Salir
        </button>
        <p>
          <b>{AGENTES.length} agentes</b> · {corriendo ? `${corriendo} trabajando ahora` : 'arrastra para girar, clic para abrir'}
        </p>
        <span className="espacial__der">
          <button className={`espacial__btn${auto ? ' is-on' : ''}`} onClick={() => setAuto(!auto)} title="Girar sola">
            <RotateCw size={15} />
          </button>
          <button className="espacial__btn" onClick={() => setEspacial(false)}>
            <LayoutGrid size={15} /> Escritorio
          </button>
        </span>
      </div>
      <div className="espacial__escena" onPointerDown={abajo} onPointerMove={mover} onPointerUp={arriba}>
        <div className="espacial__esfera" style={{ transform: `translateZ(${-R}px) rotateX(${giro.x}deg) rotateY(${giro.y}deg)` }}>
          {AGENTES.map((m, i) => {
            const p = PUNTOS[i]
            const r = lastRunOf(runs, m.id)
            const area = AREA_BY_ID[m.area]
            const live = r?.status === 'corriendo'
            return (
              <button
                key={m.id}
                className={`mini${live ? ' is-live' : ''}`}
                style={{ ['--c' as string]: area.color, transform: `rotateY(${p.lon}deg) rotateX(${p.lat}deg) translateZ(${R}px)` }}
                onClick={() => abrirAgente(m.id)}
              >
                <span className="mini__bar">
                  <i />
                  <i />
                  <i />
                  <span>{area.name}</span>
                </span>
                <b className="mini__nombre">{m.name}</b>
                <span className="mini__txt">{live ? r.text.slice(-120) || 'pensando…' : r ? resultado(r.text) : m.sop.name}</span>
                <span className="mini__pie">
                  {live ? 'trabajando…' : r ? `${usd(r.costo)} · ${r.modelo.replace('claude-', '')}` : 'en pausa'}
                  {r && pideAprobacion(r) && !r.decision && <em>⚑</em>}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
