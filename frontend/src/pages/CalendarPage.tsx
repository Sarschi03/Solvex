import { useState } from 'react'
import { useApiResource } from '../hooks/useApiResource'
import { formatRequestDate, urgencyLabels } from '../lib/requestFlow'
import type { ScheduledService } from './SchedulingPage'
import './customer/RequestFlow.css'
import { MonthGrid } from '../components/MonthGrid'

function localMonth(date: Date) {
  return String(date.getFullYear()).padStart(4, '0') + '-' + String(date.getMonth() + 1).padStart(2, '0')
}

export default function CalendarPage({ showMonthGrid = false }: { showMonthGrid?: boolean }) {
  const [month, setMonth] = useState(() => localMonth(new Date()))
  const [day, setDay] = useState<number | null>(null)
  function changeMonth(value: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value) || value.startsWith('0000')) return
    setMonth(value)
    setDay(null)
  }
  const start = new Date(`${month}-01T00:00:00`)
  const end = new Date(start); end.setMonth(end.getMonth()+1)
  const query = new URLSearchParams({ from: start.toISOString(),to:end.toISOString() })
  const { data,loading,error,reload } = useApiResource<{ services: ScheduledService[] }>(`/calendar?${query}`)
  const services = loading || error ? [] : data?.services ?? []
  const monthInput = <input aria-label="Mesec" className="request-filter" type="month" value={month}
    onChange={event => changeMonth(event.target.value)} />
  const days = Array.from({ length: new Date(end.getTime() - 1).getDate() }, (_, index) => {
    const date = new Date(start)
    date.setDate(index + 1)
    const next = new Date(date)
    next.setDate(index + 2)
    return { date, appointments: showMonthGrid ? services.filter(item => {
      if (!item.scheduled_at) return false
      const from = Date.parse(item.scheduled_at)
      const to = item.scheduled_end_at ? Date.parse(item.scheduled_end_at) : from + 3600000
      return from < next.getTime() && to > date.getTime()
    }) : [] }
  })
  const visible = day === null ? services : days[day - 1].appointments
  return <section className="dashboard-content request-page calendar-view" aria-label="Koledar">
    <h2>Koledar terminov</h2>
    {showMonthGrid ? <MonthGrid days={days} selected={day} onSelect={setDay} onMonth={date => changeMonth(localMonth(date))}>
      {monthInput}
    </MonthGrid> : <label>Mesec{monthInput}</label>}
    {loading && <p role="status">Nalaganje koledarja ...</p>}{error && <div role="alert">{error}<button type="button" onClick={reload}>Poskusi znova</button></div>}
    {!loading && !error && (visible.length ? visible.map(item => <article key={item.id} className="request-card"><h3>#{item.id} · {item.solar_plant_name}</h3><p>{formatRequestDate(item.scheduled_at,true)} – {formatRequestDate(item.scheduled_end_at,true)}</p><p>{item.installation_address}, {item.city} · {urgencyLabels[item.urgency as keyof typeof urgencyLabels]}</p><p>Ekipa: {item.assignments.map(member => `${member.first_name} ${member.last_name}${member.is_leader ? ' (vodja)' : ''}`).join(', ')}</p></article>) : <p>{day === null ? 'V tem mesecu ni terminov.' : 'Na izbrani dan ni terminov.'}</p>)}
  </section>
}
