import { useState } from 'react'
import { useApiResource } from '../../hooks/useApiResource'
import { formatRequestDate } from '../../lib/requestFlow'
import type { ReportPart } from '../../types'
import { DashboardIcon } from '../../components/DashboardIcon'
import './RequestFlow.css'
import './OwnerServices.css'
type HistoryService={id:string;service_type:string;performed_at:string|null;request_type:string|null;reported_problem:string|null;customer_summary:string|null;outcome:string|null;plant_condition:string|null;parts_used:ReportPart[]}
const labels:Record<string,string>={cleaning:'Čiščenje panelov',electrical:'Elektro servis',installer:'Montaža',operational:'Deluje normalno',limited:'Omejeno delovanje',not_operational:'Ne deluje'}
function PlantHistory({ id }: { id: string }) {
  const { data, loading, error, reload } = useApiResource<{ services: HistoryService[] }>(`/plants/${id}/history`)
  return (
    <section className="owner-history-results" aria-label="Zgodovina izbrane elektrarne" aria-busy={loading}>
      {loading && <p className="owner-service-message" role="status">Nalaganje zgodovine ...</p>}
      {error && <div className="owner-service-message" role="alert"><p>{error}</p><button onClick={reload}>Poskusi znova</button></div>}
      {!loading && !error && data && <>
        <div className="owner-services-section-heading"><h2>Opravljeni servisi</h2><span className="owner-service-count" aria-label={`Število servisov: ${data.services.length}`}>{data.services.length}</span></div>
        {data.services.length === 0 && <div className="owner-service-empty"><DashboardIcon name="history" /><p>Ta elektrarna še nima opravljenih servisov.</p><a className="owner-service-inline-link" href="#lastnik/inspection">Naroči prvi pregled<DashboardIcon name="arrow" /></a></div>}
        <div className="owner-history-timeline">
          {data.services.map(item => <article className="owner-service-card owner-history-card" key={item.id}>
            <header className="owner-history-card-header">
              <div><span className="owner-service-reference">Servis #{item.id}</span><h3>{labels[item.service_type] ?? item.service_type}</h3><p className="owner-history-date"><DashboardIcon name="history" />{formatRequestDate(item.performed_at)}</p></div>
              <span className="owner-service-status" data-state={item.outcome === 'resolved' ? 'completed' : item.outcome === 'follow_up' ? 'follow_up' : 'unknown'}>{item.outcome === 'resolved' ? 'Odpravljeno / pregled opravljen' : item.outcome === 'follow_up' ? 'Potreben je nadaljnji poseg.' : 'Rezultat ni zabeležen.'}</span>
            </header>
            <div className="owner-history-card-body">
              <section className="owner-history-summary"><h4>Opravljeno delo</h4><p>{item.customer_summary || 'Za ta starejši servis ločen povzetek za lastnika ni zabeležen.'}</p>
                {(item.request_type === 'regular_inspection' || item.reported_problem || item.plant_condition) && <dl className="owner-history-facts">
                  {item.request_type === 'regular_inspection' && <div><dt>Vrsta obiska</dt><dd>Redni pregled</dd></div>}
                  {item.reported_problem && <div><dt>Prijavljena težava</dt><dd>{item.reported_problem}</dd></div>}
                  {item.plant_condition && <div><dt>Stanje elektrarne</dt><dd>{labels[item.plant_condition] ?? item.plant_condition}</dd></div>}
                </dl>}
              </section>
              <section className="owner-history-parts"><h4>Porabljeni in zamenjani deli</h4>
                {item.parts_used.length > 0 ? <ul>{item.parts_used.map((part, index) => <li key={index}><div><strong>{part.name}</strong><span>{part.replaced ? 'Menjava / namestitev' : 'Poraba'}{part.manufacturer && ` · ${part.manufacturer}`}{part.installed_on && ` · ${formatRequestDate(part.installed_on)}`}</span></div><b>{part.quantity} kos</b></li>)}</ul> : <p>Ni zabeleženih delov.</p>}
              </section>
            </div>
          </article>)}
        </div>
      </>}
    </section>
  )
}
export default function ServiceHistoryPage() {
  const { data, loading, error, reload } = useApiResource<{ plants: { id: string; name: string }[] }>('/plants')
  const [selected, setSelected] = useState('')
  const id = selected || data?.plants[0]?.id
  return (
    <section className="dashboard-content request-page owner-services-page" aria-label="Pretekli servisi">
      <header className="owner-services-header"><div><h1>Pretekli servisi</h1><p>Opravljeno delo po elektrarni, od najnovejšega servisa.</p></div><a className="owner-service-action owner-service-action-primary" href="#lastnik/inspection">Naroči pregled<DashboardIcon name="arrow" /></a></header>
      {loading && <p className="owner-service-message" role="status">Nalaganje elektrarn ...</p>}
      {error && <div className="owner-service-message" role="alert"><p>{error}</p><button onClick={reload}>Poskusi znova</button></div>}
      {!loading && !error && data?.plants.length === 0 && <div className="owner-service-empty"><DashboardIcon name="plants" /><p>Najprej dodaj svojo elektrarno.</p><a className="owner-service-inline-link" href="#lastnik/plants">Moje elektrarne<DashboardIcon name="arrow" /></a></div>}
      {!!data?.plants.length && <div className="owner-services-toolbar"><label className="owner-history-filter">Elektrarna<select value={id} onChange={event => setSelected(event.target.value)} disabled={loading}>{data.plants.map(plant => <option key={plant.id} value={plant.id}>{plant.name}</option>)}</select></label><span className="owner-services-hint">Od najnovejšega do najstarejšega</span></div>}
      {id && <PlantHistory key={id} id={id} />}
    </section>
  )
}
