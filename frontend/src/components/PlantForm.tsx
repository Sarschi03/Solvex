import { useState, type SubmitEvent } from 'react'
import type { Plant } from '../types'
import { requestApi, requestError } from '../lib/requestFlow'

const fields = [
  ['name', 'Ime elektrarne', 'text', 100], ['installation_address', 'Naslov namestitve', 'text', 1000],
  ['postal_code', 'Poštna številka', 'text', 20], ['city', 'Kraj', 'text', 100],
  ['manufacturer', 'Proizvajalec', 'text', 100], ['installed_capacity_kw', 'Moč (kW)', 'number', 0],
  ['panel_count', 'Število panelov', 'number', 0], ['installed_on', 'Datum namestitve', 'date', 0],
  ['installation_year', 'Leto namestitve', 'number', 0],
] as const
export default function PlantForm({ plant, onSaved, onCancel }: { plant?: Plant; onSaved: (plant: Plant) => void; onCancel: () => void }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(([key]) => [key, String(plant?.[key] ?? '')])))
  const [battery, setBattery] = useState(plant?.has_battery ?? false)
  const [capacity, setCapacity] = useState(plant?.battery_capacity_kwh ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const date = values.installed_on
    if (date && (Number.isNaN(new Date(date).getTime()) || new Date(date).toISOString().slice(0, 10) !== date || (values.installation_year && Number(values.installation_year) !== Number(date.slice(0, 4))))) {
      setError('Datum mora biti veljaven in se ujemati z letom namestitve.'); return
    }
    const body = { ...values, manufacturer: values.manufacturer || null,
      installed_capacity_kw: values.installed_capacity_kw || null,
      panel_count: values.panel_count ? Number(values.panel_count) : null,
      installed_on: date || null, installation_year: values.installation_year ? Number(values.installation_year) : null,
      has_battery: battery, battery_capacity_kwh: battery ? capacity || null : null }
    setBusy(true)
    try { const result = await requestApi<{ plant: Plant }>(`/plants${plant ? '/' + plant.id : ''}`, { method: plant ? 'PATCH' : 'POST', body: JSON.stringify(body) }); onSaved(result.plant) }
    catch (reason) { setError(requestError(reason)) }
    finally { setBusy(false) }
  }
  return <form className="request-card request-form" onSubmit={event => void save(event)}><h2>{plant ? 'Uredi elektrarno' : 'Nova elektrarna'}</h2>
    {fields.map(([key, label, type, max]) => <label key={key}>{label}<input type={type} value={values[key]} required={['name', 'installation_address', 'postal_code', 'city'].includes(key)} maxLength={max || undefined}
      pattern={key === 'postal_code' ? '[0-9]+' : undefined} min={type === 'number' ? key === 'installed_capacity_kw' ? 0.01 : 1 : undefined}
      max={key === 'installation_year' ? 9999 : key === 'panel_count' ? 2147483647 : key === 'installed_capacity_kw' ? 99999999.99 : undefined}
      step={key === 'installed_capacity_kw' ? '0.01' : type === 'number' ? '1' : undefined}
      onChange={event => setValues({ ...values, [key]: event.target.value })} /></label>)}
    <label><input type="checkbox" checked={battery} onChange={event => { setBattery(event.target.checked); if (!event.target.checked) setCapacity('') }} />Ima baterijo</label>
    {battery && <label>Kapaciteta baterije (kWh)<input type="number" min="0.01" max="99999999.99" step="0.01" value={capacity} onChange={event => setCapacity(event.target.value)} /></label>}
    {error && <p role="alert">{error}</p>}<button disabled={busy}>{busy ? 'Shranjevanje ...' : 'Shrani elektrarno'}</button><button type="button" disabled={busy} onClick={onCancel}>Prekliči</button>
  </form>
}
