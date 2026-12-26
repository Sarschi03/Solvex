import type { ReactNode } from 'react'
import { DashboardIcon } from './DashboardIcon'
import './MonthGrid.css'

type MonthGridProps = {
  days: { date: Date; appointments: unknown[] }[]
  selected: number | null
  onSelect: (day: number | null) => void
  onMonth: (month: Date) => void
  children: ReactNode
}

export function MonthGrid({ days, selected, onSelect, onMonth, children }: MonthGridProps) {
  const today = new Date()
  const first = days[0].date
  function move(offset: number) {
    const target = new Date(first)
    target.setMonth(target.getMonth() + offset)
    onMonth(target)
  }

  return <div className="month-grid">
    <div className="month-toolbar">
      <button type="button" aria-label="Prejšnji mesec" onClick={() => move(-1)}><DashboardIcon name="arrow" /></button>
      {children}
      <button type="button" aria-label="Naslednji mesec" onClick={() => move(1)}><DashboardIcon name="arrow" /></button>
      <button type="button" onClick={() => onMonth(today)}>Danes</button>
    </div>
    <div className="month-days">
      {['Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob', 'Ned'].map(label => <span key={label}>{label}</span>)}
      {days.map(({ date, appointments }) => {
        const day = date.getDate()
        const count = appointments.length
        return <button key={day} type="button"
          style={day === 1 ? { gridColumnStart: (date.getDay() + 6) % 7 + 1 } : undefined}
          aria-label={date.toLocaleDateString('sl-SI', { dateStyle: 'long' }) + ' · Število terminov: ' + count}
          aria-current={date.toDateString() === today.toDateString() ? 'date' : undefined}
          aria-pressed={selected === day} onClick={() => onSelect(selected === day ? null : day)}>
          {day}{count > 0 && <span>{count}</span>}
        </button>
      })}
    </div>
    <div className="month-caption">
      <span>{selected ? days[selected - 1].date.toLocaleDateString('sl-SI', { dateStyle: 'long' }) : 'Vsi termini v mesecu'}</span>
      {selected && <button type="button" onClick={() => onSelect(null)}>Prikaži vse</button>}
    </div>
  </div>
}
