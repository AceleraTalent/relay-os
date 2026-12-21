import { useEffect, useRef, useState } from 'react'
import type { Layout, Pos } from './model'
import { NODE_BY_ID, RING_DELAY } from './model'

const DUR = 0.95
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

function lerpPos(a: Pos, b: Pos, t: number): Pos {
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), s: mix(a.s, b.s, t), o: mix(a.o, b.o, t), label: t > 0.7 ? b.label : a.label }
}

// Interpola entre el layout actual y el nuevo, con retardo por anillo; solo re-renderiza mientras anima
export function useTween(target: Layout, initial: Layout, reduced: boolean): Layout {
  const cur = useRef<Layout>(initial)
  const [, force] = useState(0)

  useEffect(() => {
    const from = cur.current
    if (reduced) {
      cur.current = target
      force((n) => n + 1)
      return
    }
    const t0 = performance.now()
    let raf = 0
    const tick = () => {
      const el = (performance.now() - t0) / 1000
      const nodes: Record<string, Pos> = {}
      let done = true
      for (const id in target.nodes) {
        const d = RING_DELAY[NODE_BY_ID[id].kind]
        const k = Math.min(1, Math.max(0, (el - d) / DUR))
        if (k < 1) done = false
        nodes[id] = lerpPos(from.nodes[id] ?? target.nodes[id], target.nodes[id], ease(k))
      }
      const kb = ease(Math.min(1, el / DUR))
      if (kb < 1) done = false
      cur.current = {
        nodes,
        brain: { x: mix(from.brain.x, target.brain.x, kb), y: mix(from.brain.y, target.brain.y, kb), r: mix(from.brain.r, target.brain.r, kb) },
        vb: target.vb.map((v, i) => mix(from.vb[i], v, kb)) as Layout['vb'],
      }
      force((n) => n + 1)
      if (!done) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, reduced])

  return cur.current
}
