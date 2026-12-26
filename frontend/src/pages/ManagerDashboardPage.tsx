import FeatureControlsPage from './FeatureControlsPage'
import { useState } from 'react'
import { DashboardHeader } from '../components/DashboardHeader'
import { DashboardIcon } from '../components/DashboardIcon'
import { StaffOverview } from '../components/StaffOverview'
import { ManagerRequestInbox } from '../components/ManagerRequestInbox'
import { useManagerData, type ManagerView } from '../hooks/useManagerData'
import type { Account } from '../types'
import ProfilePage from './ProfilePage'
import SchedulingPage from './SchedulingPage'
import CalendarPage from './CalendarPage'
import InventoryPage from './InventoryPage'
import AnalyticsPage from './AnalyticsPage'
import { formatRequestDate } from '../lib/requestFlow'
import { TechnicianPortrait } from '../components/TechnicianPortrait'
import { ReportSummary } from '../components/ReportSummary'
import './DashboardPage.css'
import './ManagerDashboardPage.css'
import './ManagerPages.css'

const navigation = [
  ['overview', 'Pregled', 'home'], ['requests', 'Zahtevki', 'inbox'], ['services', 'Servisi', 'services'],
  ['employees', 'Serviserji', 'team'], ['reports', 'Oddana poročila', 'report'],
  ['calendar', 'Koledar', 'calendar'], ['inventory', 'Zaloga', 'box'],
  ['planning', 'Razporeditev', 'planning'],
  ['analytics', 'Analize', 'chart'], ['features', 'Funkcionalnosti', 'controls'],
] as const

const shortcuts = [
  ['requests', 'Poglej zahtevke', 'Okvare in redni pregledi', 'inbox', 'white'],
  ['planning', 'Razporedi delo', 'Dodelitve ekip in terminov', 'planning', 'green'],
  ['employees', 'Preveri ekipo', 'Obremenitev serviserjev', 'team', 'black'],
] as const
const labels: Record<string, string> = { cleaning: 'Čiščenje', electrical: 'Elektro servis', installer: 'Montaža', planned: 'Načrtovan', scheduled: 'Dogovorjen', in_progress: 'V teku', completed: 'Zaključen', cancelled: 'Preklican', submitted: 'Oddan', reviewing: 'V pregledu', rejected: 'Zavrnjen', fault_report: 'Prijava okvare', regular_inspection: 'Redni pregled', nujno: 'Nujno', resno: 'Resno', standardno: 'Standardno' }
const label = (value: string) => labels[value] ?? value

export default function ManagerDashboardPage({ account, onAccountChange, onLogout }: {
  account: Account; onAccountChange: (account: Account) => void; onLogout: () => void
}) {
  const [view, setView] = useState<ManagerView>('overview')
  const [search, setSearch] = useState('')
  const [planningRequestId,setPlanningRequestId] = useState<string>()
  const { data, loading, error, retry } = useManagerData(view)
  const matches = (values: (string | null)[]) => values.join(' ').toLocaleLowerCase('sl').includes(search.toLocaleLowerCase('sl'))
  function navigate(next: ManagerView) { setSearch(''); setView(next) }
  const empty = !loading && !error && ((view === 'services' && data.services?.length === 0) || (view === 'requests' && data.requests?.length === 0) || (view === 'employees' && data.employees?.length === 0) || (view === 'reports' && data.reports?.length === 0))
  return <main className={`dashboard-page manager-dashboard staff-dashboard${view === 'requests' ? ' manager-requests' : ''}`}>
    <aside className="dashboard-sidebar">
      <nav className="sidebar-navigation" aria-label="Navigacija vodje servisa">
        {navigation.map(([id, title, icon]) => <button key={id} type="button" className={`sidebar-link${view === id ? ' active' : ''}`} title={title} aria-label={title} aria-current={view === id ? 'page' : undefined} onClick={() => navigate(id)}><DashboardIcon name={icon} /><span className="sidebar-label">{title}</span></button>)}
      </nav>
      <button className="sidebar-logout" type="button" aria-label="Odjava" title="Odjava" onClick={onLogout}><DashboardIcon name="logout" /></button>
    </aside>
    <DashboardHeader isProfile={view === 'profile'} onProfile={() => navigate('profile')} profileImage={account.profile_image_data} searchValue={search} searchLabel="Išči po pregledu vodje" onSearch={setSearch} />
    {view !== 'overview' && <StaffOverview name={account.first_name} compact />}
    {view === 'features' ? <FeatureControlsPage/> : view === 'profile' ? <ProfilePage account={account} onAccountChange={onAccountChange} /> : view === 'analytics' ? <AnalyticsPage/> : view === 'planning' ? <SchedulingPage requestId={planningRequestId} /> : view === 'calendar' ? <CalendarPage showMonthGrid /> : view === 'inventory' ? <InventoryPage /> : <section className="dashboard-content manager-content">
      {view === 'overview' ? <StaffOverview name={account.first_name} metrics={data.overview && [
        { label: 'Aktivni servisi', value: data.overview.active_services, icon: 'services' },
        { label: 'Odprti zahtevki', value: data.overview.pending_requests, icon: 'inbox' },
        { label: 'Serviserji', value: data.overview.employees, icon: 'team' },
        { label: 'Oddana poročila', value: data.overview.submitted_reports, icon: 'report' },
      ]} /> : <h1>{navigation.find(([id]) => id === view)?.[1]}</h1>}
      {loading && <p role="status">Nalaganje podatkov ...</p>}
      {error && <div role="alert"><p>{error}</p><button type="button" onClick={retry}>Poskusi znova</button></div>}
      {view === 'overview' && <section className="manager-shortcuts">
        <h2>Hitri dostop</h2>
        <div>
          {shortcuts.map(([id, title, description, icon, color]) => <button key={id} type="button"
            className={`customer-quick-link customer-quick-link-${color}`} onClick={() => navigate(id)}>
            <span className="customer-quick-watermark" aria-hidden="true"><DashboardIcon name={icon} /></span>
            <span className="customer-quick-icon"><DashboardIcon name="arrow" /></span>
            <span><strong>{title}</strong><small>{description}</small></span>
          </button>)}
        </div>
      </section>}
      {empty && <p>Za zdaj ni podatkov.</p>}
      {view === 'requests' && <ManagerRequestInbox requests={data.requests ?? []} search={search} loading={loading} onChanged={retry} onAssign={id=>{setPlanningRequestId(id);setView('planning')}} />}
      <div className="manager-records">
        {view === 'services' && data.services?.filter(item => matches([item.solar_plant_name, item.customer_first_name, item.customer_last_name, item.employee_first_name, item.employee_last_name, item.city, label(item.service_type), label(item.status)])).map(item =>
          <article key={item.id} className="manager-service">
            <div className="record-meta"><span><DashboardIcon name="services" />{label(item.service_type)}</span>
              <span className="request-badge">{label(item.status)}</span>
            </div>
            <h2>{item.solar_plant_name}</h2>
            <p>{item.customer_first_name} {item.customer_last_name}</p>
            <p>{item.installation_address}, {item.city}</p>
            <dl>
              <dt>Termin</dt><dd>{formatRequestDate(item.scheduled_at, true)}</dd>
              <dt>Nujnost</dt><dd>{label(item.urgency)}</dd>
              <dt>Serviser</dt><dd>{item.employee_first_name ? [item.employee_first_name, item.employee_last_name].join(' ') : 'Ni dodeljen'}</dd>
            </dl>
          </article>)}
        {view === 'employees' && data.employees?.map((item, index) => matches([item.first_name, item.last_name, item.email, label(item.service_type)]) &&
          <article key={item.id} className="manager-person">
            <TechnicianPortrait employee={item} index={index} />
            <div><h2>{item.first_name} {item.last_name}</h2><p>{label(item.service_type)}</p></div>
            <a href={'mailto:' + item.email}>{item.email}</a>
            <span>Aktivni servisi: {item.active_services}</span>
          </article>)}
        {view === 'reports' && data.reports?.filter(item => matches([item.solar_plant_name, item.employee_first_name, item.employee_last_name, item.work_summary, item.findings, item.recommendations])).map(item =>
          <article key={item.id} className="manager-report">
            <div className="record-meta"><span><DashboardIcon name="report" />Poročilo #{item.id}</span>{formatRequestDate(item.submitted_at ?? item.reported_at)}</div>
            <h2>{item.solar_plant_name}</h2>
            <p>{item.employee_first_name} {item.employee_last_name} · {label(item.service_type)}</p>
            <h3>Opravljeno delo</h3><p>{item.work_summary}</p>
            <details>
              <summary>Podrobnosti poročila</summary>
              {item.findings && <><h3>Ugotovitve</h3><p>{item.findings}</p></>}
              {item.recommendations && <><h3>Priporočila</h3><p>{item.recommendations}</p></>}
              <ReportSummary report={item} />
            </details>
          </article>)}
      </div>
    </section>}
  </main>
}
