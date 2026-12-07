import { Fragment, useState } from 'react'
import type { Plant } from '../../types'
import PlantForm from '../../components/PlantForm'
import { useApiResource } from '../../hooks/useApiResource'
import { formatRequestDate } from '../../lib/requestFlow'
import { OwnerHouseModel } from '../../components/OwnerHouseModel'
import { DashboardIcon } from '../../components/DashboardIcon'
import './RequestFlow.css'
import './OwnerHouseBackdrop.css'
import './PlantsPage.css'
export default function PlantsPage() {
  const { data, loading, error, reload } = useApiResource<{ plants: Plant[] }>('/plants')
  const [editor, setEditor] = useState<Plant | 'new' | null>(null)
  const [selected, setSelected] = useState<Plant | null>(null)
  const [notice, setNotice] = useState('')
  return <section className="dashboard-content request-page plants-page">
    <header className="plants-page-heading"><div><h1>Moje elektrarne</h1><p>Vaša elektrarna. vaša energija</p></div>
      <button className="plants-add-button" aria-label="Dodaj elektrarno" title="Dodaj elektrarno" onClick={() => { setEditor('new'); setNotice('') }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>
    </header>
    <div className="plants-stage">
      <OwnerHouseModel />
      <div className="plants-model-space" aria-hidden="true" />
      <section className="plants-panel" aria-label="Elektrarne na vašem domu">
        {loading && <p role="status">Nalaganje elektrarn ...</p>}
        {error && <div role="alert">{error}<button onClick={reload}>Poskusi znova</button></div>}
        {notice && <p className="plants-notice" role="status">{notice}</p>}
        {editor ? <PlantForm key={editor === 'new' ? 'new' : editor.id} plant={editor === 'new' ? undefined : editor} onCancel={() => setEditor(null)} onSaved={plant => { setEditor(null); setSelected(plant); setNotice('Elektrarna je shranjena.'); reload() }} /> : <>
          {!loading && !error && data?.plants.length === 0 && <div className="plants-empty"><DashboardIcon name="plants" /><h2>Prostor za vašo energijo</h2><p>Še nimate elektrarn. Dodajte prvo elektrarno.</p></div>}
          {data?.plants.map(plant => <article className={`plant-home-card${selected?.id === plant.id ? ' plant-home-card-selected' : ''}`} key={plant.id}>
            <div className="plant-card-heading"><span className="plant-card-symbol"><DashboardIcon name="plants" /></span><button className="plant-edit-button" aria-label={`Uredi ${plant.name}`} title={`Uredi ${plant.name}`} onClick={() => { setEditor(plant); setNotice('') }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m15 4 5 5M4 20l5-1L20 8a3.5 3.5 0 0 0-5-5L4 14Z" /></svg></button></div>
            <h2><button className="plant-name-button" aria-label={`Ogled ${plant.name}`} aria-expanded={selected?.id === plant.id} onClick={() => setSelected(plant)}>{plant.name}</button></h2><p className="plant-card-address">{plant.installation_address}, {plant.postal_code} {plant.city}</p>
            <dl className="plant-card-metrics"><div><dt>Moč</dt><dd>{plant.installed_capacity_kw ? `${new Intl.NumberFormat('sl-SI', { maximumFractionDigits: 2 }).format(Number(plant.installed_capacity_kw))} kW` : 'Ni podatka'}</dd></div><div><dt>Paneli</dt><dd>{plant.panel_count ?? 'Ni podatka'}</dd></div><div><dt>Baterija</dt><dd>{plant.has_battery ? 'Da' : 'Ne'}</dd></div></dl>
          </article>)}
          {selected && <article className="request-card plant-details" aria-label="Podatki elektrarne"><h2>{selected.name}</h2><dl>{Object.entries({ Naslov: `${selected.installation_address}, ${selected.postal_code} ${selected.city}`, Proizvajalec: selected.manufacturer, 'Moč (kW)': selected.installed_capacity_kw, Paneli: selected.panel_count, Baterija: selected.has_battery ? 'Da' : 'Ne', 'Kapaciteta (kWh)': selected.battery_capacity_kwh, Namestitev: formatRequestDate(selected.installed_on), Leto: selected.installation_year }).map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd>{value ?? 'Ni podatka'}</dd></Fragment>)}</dl><button onClick={() => setSelected(null)}>Zapri podatke</button></article>}
        </>}
      </section>
    </div>
  </section>
}
