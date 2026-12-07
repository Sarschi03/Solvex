import { useState } from 'react'
import { useApiResource } from '../../hooks/useApiResource'
import { extraServiceLabels, formatRequestDate, requestTypeLabels, statusLabels, type CustomerRequest, type CustomerService } from '../../lib/requestFlow'
import { DashboardIcon } from '../../components/DashboardIcon'
import './RequestFlow.css'
import './OwnerServices.css'

const closed = ['completed', 'rejected', 'cancelled']
const serviceLabels: Record<string, string> = { cleaning: 'Čiščenje', electrical: 'Elektro servis', installer: 'Montaža' }
export default function CurrentServicesPage() {
  const { data, loading, error, reload } = useApiResource<{ requests: CustomerRequest[]; services: CustomerService[] }>('/requests')
  const [showClosed, setShowClosed] = useState(false)
  const requests = (data?.requests ?? []).filter(item => showClosed || !closed.includes(item.status))
  const services = (data?.services ?? []).filter(item => showClosed || !closed.includes(item.status))
  return (
    <section className="dashboard-content request-page owner-services-page" aria-label="Trenutni servisi" aria-busy={loading}>
      <header className="owner-services-header">
        <div><h1>Moja naročila servisov</h1><p>Vaši zahtevki in dogovorjeni obiski servisne ekipe.</p></div>
        <div className="owner-services-actions">
          <a className="owner-service-action" href="#lastnik/fault">Prijavi okvaro<DashboardIcon name="arrow" /></a>
          <a className="owner-service-action owner-service-action-primary" href="#lastnik/inspection">Naroči pregled<DashboardIcon name="arrow" /></a>
        </div>
      </header>
      <div className="owner-services-toolbar">
        <label className="owner-closed-toggle"><input type="checkbox" checked={showClosed} onChange={event => setShowClosed(event.target.checked)} />Prikaži tudi zaključene</label>
        <button className="owner-refresh-button" type="button" onClick={reload} disabled={loading}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3" /></svg>Osveži</button>
      </div>
      {loading && <p className="owner-service-message" role="status">Nalaganje zahtevkov ...</p>}
      {error && <div className="owner-service-message" role="alert"><p>{error}</p><button type="button" onClick={reload}>Poskusi znova</button></div>}
      {!loading && !error && <div className="owner-services-columns">
        <section className="owner-services-column" aria-labelledby="owner-requests-title">
          <div className="owner-services-section-heading"><h2 id="owner-requests-title">Moji zahtevki</h2><span className="owner-service-count" aria-label={`Število zahtevkov: ${requests.length}`}>{requests.length}</span></div>
          <div className="owner-service-list">
            {requests.length === 0 && <div className="owner-service-empty"><DashboardIcon name="services" /><p>Trenutno nimaš {showClosed ? '' : 'odprtih '}zahtevkov.</p></div>}
            {requests.map(item => <article className="owner-service-card" key={item.id}>
              <div className="owner-service-card-top"><DashboardIcon name={item.request_type === 'fault_report' ? 'information' : 'services'} /><span className="owner-service-status" data-state={item.status}>{statusLabels[item.status] ?? item.status}</span></div>
              <h3>{requestTypeLabels[item.request_type]} #{item.id}<span className="owner-service-plant"> · {item.solar_plant_name}</span></h3>
              <p className="owner-service-address">{item.installation_address}, {item.postal_code} {item.city}</p>
              {item.fault_type && <p className="owner-service-note">Vrsta okvare: {item.fault_type}</p>}
              {item.description && <p className="owner-service-description">{item.description}</p>}
              {(item.requested_services ?? []).length > 0 && <div className="owner-service-extras"><span>Dodatne storitve</span><ul>{item.requested_services.map(value => <li key={value}>{extraServiceLabels[value] ?? value}</li>)}</ul></div>}
              <dl className="owner-service-meta"><div><dt>Oddano</dt><dd>{formatRequestDate(item.requested_at, true)}</dd></div><div><dt>Želeni datum</dt><dd>{formatRequestDate(item.preferred_date)}</dd></div></dl>
            </article>)}
          </div>
        </section>
        <section className="owner-services-column" aria-labelledby="owner-appointments-title">
          <div className="owner-services-section-heading"><h2 id="owner-appointments-title">Dogovorjeni obiski</h2><span className="owner-service-count" aria-label={`Število obiskov: ${services.length}`}>{services.length}</span></div>
          <div className="owner-service-list">
            {services.length === 0 && <div className="owner-service-empty"><DashboardIcon name="history" /><p>Trenutno nimate dogovorjenih obiskov. Ko servisna ekipa potrdi termin, bo prikazan tukaj.</p></div>}
            {services.map(item => <article className="owner-service-card owner-appointment-card" key={item.id}>
              <div className="owner-service-card-top"><span className="owner-service-reference">Servis #{item.id}</span><span className="owner-service-status" data-state={item.status}>{statusLabels[item.status] ?? item.status}</span></div>
              <h3>{item.solar_plant_name} · {serviceLabels[item.service_type] ?? item.service_type}</h3>
              <div className="owner-appointment-date"><DashboardIcon name="history" /><div><span>Termin obiska</span><strong>{formatRequestDate(item.scheduled_at, true)}</strong></div></div>
              {(item.id_service_request || item.completed_at) && <dl className="owner-service-meta">{item.id_service_request && <div><dt>Zahtevek</dt><dd>#{item.id_service_request}</dd></div>}{item.completed_at && <div><dt>Zaključeno</dt><dd>{formatRequestDate(item.completed_at, true)}</dd></div>}</dl>}
            </article>)}
          </div>
        </section>
      </div>}
    </section>
  )
}
