// Barra lateral de vidrio: navegación con atajos, quién trabaja ahora y el estado de Claude Code.
import { useEffect, useState } from 'react'
import { BrainCircuit, CircleDollarSign, Inbox, Network, SquareTerminal } from 'lucide-react'
import type { ReactNode } from 'react'
import { AREA_BY_ID, MEMBERS, MEMBER_BY_ID } from '../data/org'
import { gasto, inicioDeHoy, ktok, pendientes, usd, useAgentes } from '../agentes'
import { useStore } from '../store'
import { Logo } from './Chrome'

const MAC = navigator.platform.toLowerCase().includes('mac')
export const TECLA = MAC ? '⌘' : 'Ctrl '

function Item({ icon, label, k, on, badge, onClick }: { icon: ReactNode; label: string; k: number; on: boolean; badge?: number; onClick: () => void }) {
  return (
    <button className={`side__item${on ? ' is-on' : ''}`} onClick={onClick}>
      {icon}
      <span>{label}</span>
      {badge ? <b className="side__badge">{badge}</b> : <kbd>{TECLA}{k}</kbd>}
    </button>
  )
}

// Anillo: cuántos agentes trabajaron hoy de los que tiene la empresa
function Anillo({ v, max }: { v: number; max: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" className="anillo">
      <circle cx="32" cy="32" r={r} className="anillo__track" />
      <circle cx="32" cy="32" r={r} className="anillo__val" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, v / max))} />
      <text x="32" y="30" textAnchor="middle" className="anillo__n">{v}</text>
      <text x="32" y="43" textAnchor="middle" className="anillo__d">de {max}</text>
    </svg>
  )
}

export function Sidebar() {
  const seccion = useStore((s) => s.seccion)
  const view = useStore((s) => s.view)
  const sel = useStore((s) => s.sel)
  const home = useStore((s) => s.home)
  const openBrain = useStore((s) => s.openBrain)
  const setSeccion = useStore((s) => s.setSeccion)
  const select = useStore((s) => s.select)
  const runs = useAgentes((s) => s.runs)
  const [claude, setClaude] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    fetch('/api/estado')
      .then((r) => r.json())
      .then((e) => setClaude(e.claude))
      .catch(() => setClaude(null))
  }, [])

  const busy = runs.filter((r) => r.status === 'corriendo')
  const hoy0 = inicioDeHoy()
  const activosHoy = new Set(runs.filter((r) => r.at >= hoy0).map((r) => r.member)).size
  const totalAgentes = MEMBERS.filter((m) => m.kind === 'agent').length
  const g = gasto(runs)
  const nPend = pendientes(runs).length

  return (
    <aside className="side">
      <div className="side__brand">
        <Logo />
        <span className="brand__product">OS</span>
      </div>

      <nav className="side__nav">
        <Item icon={<Network size={16} />} label="Mapa" k={1} on={seccion === 'mapa' && view !== 'brain'} onClick={home} />
        <Item icon={<SquareTerminal size={16} />} label="Agentes" k={2} on={seccion === 'agentes'} onClick={() => setSeccion('agentes')} />
        <Item icon={<BrainCircuit size={16} />} label="Cerebro" k={3} on={seccion === 'mapa' && view === 'brain'} onClick={openBrain} />
        <Item icon={<CircleDollarSign size={16} />} label="Gasto" k={4} on={sel?.kind === 'gasto'} onClick={() => select({ kind: 'gasto' })} />
        <Item icon={<Inbox size={16} />} label="Bandeja" k={5} on={sel?.kind === 'aprobaciones'} badge={nPend} onClick={() => select({ kind: 'aprobaciones' })} />
      </nav>

      <div className="side__sec">
        <p className="side__k">Trabajando ahora</p>
        {busy.length ? (
          <div className="side__live">
            {busy.map((r) => {
              const m = MEMBER_BY_ID[r.member]
              return (
                <button key={r.id} className="side__agent" style={{ ['--c' as string]: AREA_BY_ID[m.area].color }} onClick={() => setSeccion('agentes')}>
                  <i />
                  {m.name}
                </button>
              )
            })}
          </div>
        ) : (
          <p className="side__quiet">Nadie por ahora. Toca «Arrancar el día».</p>
        )}
      </div>

      <div className="side__foot">
        <div className="side__uso">
          <Anillo v={activosHoy} max={totalAgentes} />
          <div>
            <p className="side__k">Agentes activos hoy</p>
            <p className="side__big">{usd(g.hoy)}</p>
            <p className="side__small">{ktok(g.tokensHoy)} tokens · {usd(g.mes)}/mes</p>
          </div>
        </div>
        <p className={`side__claude${claude ? ' is-ok' : claude === null ? ' is-off' : ''}`}>
          <i />
          {claude ? `Claude Code ${claude} · tu plan` : claude === null ? 'No encuentro Claude Code' : 'Buscando Claude Code…'}
        </p>
      </div>
    </aside>
  )
}
