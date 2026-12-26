import type { Service } from '../types'
import { greetingAt } from '../lib/greeting'
import { DashboardIcon } from './DashboardIcon'
import './StaffOverview.css'

type Metric = { label: string; value: number; icon: 'services' | 'inbox' | 'team' | 'report' | 'alert' }

export function StaffOverview({ name, compact = false, metrics, schedule }: {
  name: string
  compact?: boolean
  metrics?: Metric[]
  schedule?: Service[]
}) {
  const today = new Date()
  const Title = compact ? 'p' : 'h1'
  return <div className={compact ? 'staff-overview staff-banner' : 'staff-overview'}>
    <div className="staff-welcome">
      <span className="staff-date">
        <DashboardIcon name="calendar" />
        {today.toLocaleDateString('sl-SI', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      </span>
      <Title>{greetingAt(today)} {name},<br /><span>kakšna je tvoja energija danes?</span></Title>
    </div>
    {metrics && <div className="staff-metrics">
      {metrics.map(({ label, value, icon }) => <div key={label} className="staff-panel">
        <DashboardIcon name={icon} />
        <span>{label}</span>
        <strong>{value}</strong>
      </div>)}
      {schedule && <WeekChart services={schedule} today={today} />}
    </div>}
  </div>
}

function WeekChart({ services, today }: { services: Service[]; today: Date }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() + index)
    return { date, count: 0 }
  })
  for (const service of services) {
    if (!service.scheduled_at) continue
    const scheduled = new Date(service.scheduled_at)
    const day = days.find(item => item.date.toDateString() === scheduled.toDateString())
    if (day) day.count++
  }
  const max = Math.max(1, ...days.map(day => day.count))
  return <div className="staff-panel staff-week">
    <span>Termini v naslednjih 7 dneh</span>
    <div className="staff-bars">
      {days.map(({ date, count }) => <div key={date.getTime()} aria-label={`${date.toLocaleDateString('sl-SI')} · Število terminov: ${count}`} role="img">
        <span>{count}</span>
        <i style={{ height: 3 + 32 * count / max }} />
        {date.toLocaleDateString('sl-SI', { weekday: 'short' })}
      </div>)}
    </div>
  </div>
}

export function TechnicianOverview({ name, services }: { name: string; services?: Service[] }) {
  const active = services?.filter(service => !['completed', 'cancelled'].includes(service.status))
  return <StaffOverview name={name} schedule={active} metrics={active && [
    { label: 'Aktivni servisi', value: active.length, icon: 'services' },
    { label: 'Nujni servisi', value: active.filter(service => service.urgency === 'nujno').length, icon: 'alert' },
  ]} />
}
