// Una ventana del escritorio: barra con los tres botones, se arrastra, cambia de tamaño y se maximiza.
import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useVentanas } from './ventanas'
import type { Ventana as V } from './ventanas'

export function Ventana({ v, titulo, oscura, foco, children }: { v: V; titulo: string; oscura?: boolean; foco: boolean; children: ReactNode }) {
  const { cerrar, enfocar, mover, tamano, minimizar, maximizar } = useVentanas.getState()

  // Arrastrar desde la barra de título
  const arrastrar = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || v.max) return
    e.preventDefault()
    enfocar(v.id)
    const x0 = e.clientX - v.x
    const y0 = e.clientY - v.y
    const mov = (ev: PointerEvent) => mover(v.id, Math.min(window.innerWidth - 120, Math.max(-v.w + 140, ev.clientX - x0)), Math.min(window.innerHeight - 90, Math.max(28, ev.clientY - y0)))
    const fin = () => {
      window.removeEventListener('pointermove', mov)
      window.removeEventListener('pointerup', fin)
      document.body.classList.remove('arrastrando')
    }
    document.body.classList.add('arrastrando')
    window.addEventListener('pointermove', mov)
    window.addEventListener('pointerup', fin)
  }

  // Cambiar de tamaño desde la esquina de abajo a la derecha
  const estirar = (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const x0 = e.clientX - v.w
    const y0 = e.clientY - v.h
    const mov = (ev: PointerEvent) => tamano(v.id, Math.max(380, ev.clientX - x0), Math.max(260, ev.clientY - y0))
    const fin = () => {
      window.removeEventListener('pointermove', mov)
      window.removeEventListener('pointerup', fin)
      document.body.classList.remove('arrastrando')
    }
    document.body.classList.add('arrastrando')
    window.addEventListener('pointermove', mov)
    window.addEventListener('pointerup', fin)
  }

  const caja = v.max ? { left: 0, top: 28, width: '100%', height: 'calc(100% - 28px - 92px)' } : { left: v.x, top: v.y, width: v.w, height: v.h }

  return (
    <motion.section
      className={`win${oscura ? ' win--oscura' : ''}${foco ? ' is-foco' : ''}${v.max ? ' is-max' : ''}`}
      style={{ ...caja, zIndex: v.z }}
      initial={{ opacity: 0, scale: 0.94, y: 14 }}
      animate={v.min ? { opacity: 0, scale: 0.3, y: 500, pointerEvents: 'none' } : { opacity: 1, scale: 1, y: 0, pointerEvents: 'auto' }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      onPointerDown={() => enfocar(v.id)}
      aria-label={titulo}
    >
      <header className="win__bar" onPointerDown={arrastrar} onDoubleClick={() => maximizar(v.id)}>
        <span className="win__luces">
          <button className="win__luz win__luz--r" onClick={() => cerrar(v.id)} aria-label="Cerrar" />
          <button className="win__luz win__luz--a" onClick={() => minimizar(v.id)} aria-label="Minimizar" />
          <button className="win__luz win__luz--v" onClick={() => maximizar(v.id)} aria-label="Maximizar" />
        </span>
        <span className="win__titulo">{titulo}</span>
      </header>
      <div className="win__cuerpo">{children}</div>
      {!v.max && <span className="win__estirar" onPointerDown={estirar} />}
    </motion.section>
  )
}
