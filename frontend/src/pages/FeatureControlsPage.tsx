import { useState, type SubmitEvent } from 'react'
import { useApiResource } from '../hooks/useApiResource'
import { requestApi, requestError } from '../lib/requestFlow'
import type { Features, FeatureSettings } from '../types'
import InformationPage from './customer/InformationPage'
import './customer/RequestFlow.css'
type Change = { id: string; feature_key: 'recommendations' | 'useful_information'; proposed_enabled: boolean; reason: string; base_revision: number; state: 'requested' | 'prepared' | 'approved' | 'published'; test_notes: string | null }
const states = { requested: 'Zahtevano', prepared: 'Pripravljeno', approved: 'Odobreno', published: 'Objavljeno' }
const names = { recommendations: 'Priporočila', useful_information: 'Koristne informacije' }
function Preview({ change }: { change: Change }) {
  return <section className="request-card" aria-label="Izoliran predogled"><h3>Izoliran predogled</h3><p>Predlagano stanje velja samo v tem predogledu. Nastavitve aplikacije se ne spreminjajo.</p>
    {!change.proposed_enabled ? <p>{names[change.feature_key]} trenutno niso na voljo.</p> : change.feature_key === 'useful_information' ? <InformationPage /> : <p>Priporočila bodo omogočena. Dejanski letni predlogi so odvisni od opravljenih rednih pregledov in osebne nastavitve lastnika.</p>}
  </section>
}
function ChangeCard({ change, administrator, revision, onChanged }: { change: Change; administrator: boolean; revision: number; onChanged: () => void }) {
  const [notes, setNotes] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  async function transition(action: string) {
    setBusy(true); setError('')
    try { await requestApi(`/feature-changes/${change.id}/${action}`, { method: 'POST', body: JSON.stringify(action === 'prepare' ? { test_notes: notes } : {}) }); onChanged() }
    catch (reason) { setError(requestError(reason)) } finally { setBusy(false) }
  }
  const stale = revision !== change.base_revision && change.state !== 'published'
  return <article className="request-card"><h2>{names[change.feature_key]} · {change.proposed_enabled ? 'Vklop' : 'Izklop'}</h2><p>{change.reason}</p><p>Stanje: {states[change.state]} · Revizija: {change.base_revision}</p>
    {change.test_notes && <p>Preverjanje: {change.test_notes}</p>}{stale && <p role="alert">Zahteva je zastarela. Vložite novo zahtevo na aktualnih nastavitvah.</p>}
    {(change.state === 'requested' || change.state === 'prepared') && <Preview change={change} />}
    {!stale && administrator && change.state === 'requested' && <form className="request-form" onSubmit={event => { event.preventDefault(); void transition('prepare') }}><label>Opis preverjanja<textarea required maxLength={4000} value={notes} onChange={event => setNotes(event.target.value)} /></label><button disabled={busy}>Pripravi spremembo</button></form>}
    {!stale && !administrator && change.state === 'prepared' && <button disabled={busy} onClick={() => void transition('approve')}>Odobri pripravljeno spremembo</button>}
    {!stale && administrator && change.state === 'approved' && <button disabled={busy} onClick={() => void transition('publish')}>Objavi odobreno spremembo</button>}
    {error && <p role="alert">{error}</p>}
  </article>
}
export default function FeatureControlsPage({ administrator = false }: { administrator?: boolean }) {
  const features = useApiResource<Features>('/features')
  const changes = useApiResource<{ changes: Change[]; events: { id: string; change_id: string; state: keyof typeof states; actor_role: string; actor_id: string; created_at: string }[] }>('/feature-changes')
  const [key, setKey] = useState('recommendations'), [enabled, setEnabled] = useState(true), [reason, setReason] = useState(''), [busy, setBusy] = useState(false), [notice, setNotice] = useState('')
  const reload = () => { features.reload(); changes.reload() }
  async function request(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice('')
    try { await requestApi('/feature-changes', { method: 'POST', body: JSON.stringify({ feature_key: key, proposed_enabled: enabled, reason }) }); setReason(''); setNotice('Zahteva je shranjena.'); reload() }
    catch (error) { setNotice(requestError(error)) } finally { setBusy(false) }
  }
  return <section className="dashboard-content request-page"><h1>Funkcionalnosti</h1><p>Vodja zahteva spremembo. Administrator pripravi preverjanje, vlagatelj ga izrecno odobri, nato administrator objavi.</p><p>Nove funkcije zahtevajo testiran PR in razširitev dovoljenega registra v kodi.</p>
    {(features.loading || changes.loading) && <p role="status">Nalaganje funkcij ...</p>}{(features.error || changes.error) && <div role="alert">{features.error || changes.error}<button onClick={reload}>Poskusi znova</button></div>}
    <div className="feature-registry">{features.data?.registry.map(item => <p key={item.key}>{item.label}: {item.optional ? features.data?.settings[item.key as keyof FeatureSettings] ? 'Vklopljeno' : 'Izklopljeno' : 'Vedno vklopljeno, zaščiteno'}</p>)}</div>
    {!administrator && <form className="request-card request-form" onSubmit={event => void request(event)}><h2>Zahtevaj spremembo</h2><label>Funkcija<select value={key} onChange={event => setKey(event.target.value)}>{features.data?.registry.filter(item => item.optional).map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label><label><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} />Predlagan vklop</label><label>Razlog<textarea value={reason} onChange={event => setReason(event.target.value)} maxLength={2000} required /></label><button disabled={busy || !features.data}>Oddaj zahtevo</button></form>}
    {notice && <p role="status">{notice}</p>}{changes.data?.changes.length === 0 && <p>Ni zahtev za spremembe.</p>}
    {features.data && changes.data?.changes.map(change => <ChangeCard key={`${change.id}-${change.state}`} change={change} administrator={administrator} revision={features.data!.settings.revision} onChanged={reload} />)}
    <h2>Dnevnik sprememb funkcij</h2>{changes.data?.events.map(event => <p key={event.id}>Zahteva #{event.change_id} · {states[event.state]} · {event.actor_role} #{event.actor_id} · {new Date(event.created_at).toLocaleString('sl-SI')}</p>)}
  </section>
}
