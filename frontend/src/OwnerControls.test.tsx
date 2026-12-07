import AdministrationPage from './pages/AdministrationPage'
import { afterEach, it, expect, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PlantForm from './components/PlantForm'
import PlantsPage from './pages/customer/PlantsPage'
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage'
import FeatureControlsPage from './pages/FeatureControlsPage'
import type { Plant } from './types'

// Account-flow tests use jsdom, which cannot create a WebGL context.
// Load/error events for the 3D boundary are covered in OwnerHouseModel.test.tsx.
vi.mock('@google/model-viewer', () => ({}))
const plant: Plant = { id: '1', name: 'Dom', installation_address: 'Test 1', postal_code: '0200', city: 'Maribor', manufacturer: 'Solar', installed_capacity_kw: '10.50', panel_count: 24, has_battery: true, battery_capacity_kwh: '5.00', installed_on: '2020-01-01', installation_year: 2020 }
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear() })
it('creates a plant with nullable numeric/date fields and preserves postal leading zeros', async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ plant }))
  vi.stubGlobal('fetch', fetchMock)
  const onSaved = vi.fn()
  render(<PlantForm onSaved={onSaved} onCancel={() => {}} />)
  const user = userEvent.setup()
  for (const [label, value] of [['Ime elektrarne', 'Dom'], ['Naslov namestitve', 'Test 1'], ['Poštna številka', '0200'], ['Kraj', 'Maribor']]) fireEvent.change(screen.getByLabelText(label), { target: { value } })
  await user.click(screen.getByRole('button', { name: 'Shrani elektrarno' }))
  expect(onSaved).toHaveBeenCalledWith(plant)
  const body = JSON.parse(fetchMock.mock.calls[0][1].body)
  expect(body).toMatchObject({ postal_code: '0200', panel_count: null, installed_capacity_kw: null, installed_on: null, installation_year: null, manufacturer: null, battery_capacity_kwh: null, has_battery: false })
})
it('editing clears battery and optional data, rejects date/year mismatch and keeps input on API error', async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ message: 'Ime že obstaja.' }, { status: 409 }))
  vi.stubGlobal('fetch', fetchMock)
  render(<PlantForm plant={plant} onSaved={vi.fn()} onCancel={() => {}} />)
  const user = userEvent.setup()
  fireEvent.change(screen.getByLabelText('Leto namestitve'), { target: { value: '2021' } })
  await user.click(screen.getByRole('button', { name: 'Shrani elektrarno' }))
  expect((await screen.findByRole('alert')).textContent).toContain('ujemati')
  expect(fetchMock).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Leto namestitve'), { target: { value: '' } })
  fireEvent.change(screen.getByLabelText('Datum namestitve'), { target: { value: '' } })
  await user.click(screen.getByLabelText('Ima baterijo'))
  await user.click(screen.getByRole('button', { name: 'Shrani elektrarno' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Ime že obstaja.')
  expect(screen.getByLabelText('Ime elektrarne')).toHaveProperty('value', 'Dom')
  expect(fetchMock).toHaveBeenCalledWith('/api/plants/1', expect.objectContaining({ method: 'PATCH' }))
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ has_battery: false, battery_capacity_kwh: null, installed_on: null, installation_year: null, panel_count: 24, installed_capacity_kw: '10.50' })
})
it('plant list retries a network failure and shows empty state', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValue(Response.json({ plants: [] })))
  render(<PlantsPage />)
  expect(await screen.findByRole('alert')).toBeTruthy()
  await userEvent.setup().click(screen.getByRole('button', { name: 'Poskusi znova' }))
  expect(await screen.findByText('Še nimate elektrarn. Dodajte prvo elektrarno.')).toBeTruthy()
})
it('the icon-only add control creates a home installation and shows its saved card', async () => {
  let saved = false
  const fetchMock = vi.fn().mockImplementation((_url: string, options?: RequestInit) => {
    if (options?.method === 'POST') { saved = true; return Promise.resolve(Response.json({ plant })) }
    return Promise.resolve(Response.json({ plants: saved ? [plant] : [] }))
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<PlantsPage />)
  await screen.findByText('Še nimate elektrarn. Dodajte prvo elektrarno.')
  const user = userEvent.setup()
  const add = screen.getByRole('button', { name: 'Dodaj elektrarno' })
  await user.click(add)
  for (const [label, value] of [['Ime elektrarne', 'Dom'], ['Naslov namestitve', 'Test 1'], ['Poštna številka', '0200'], ['Kraj', 'Maribor']]) fireEvent.change(screen.getByLabelText(label), { target: { value } })
  await user.click(screen.getByRole('button', { name: 'Shrani elektrarno' }))
  expect(await screen.findByText('Elektrarna je shranjena.')).toBeTruthy()
  expect(await screen.findByRole('button', { name: 'Ogled Dom' })).toBeTruthy()
  expect(screen.getByRole('article', { name: 'Podatki elektrarne' })).toBeTruthy()
  expect(fetchMock).toHaveBeenCalledWith('/api/plants', expect.objectContaining({ method: 'POST' }))
})
it('plant list opens details and saves edits to the list', async () => {
  let current = plant
  vi.stubGlobal('fetch', vi.fn().mockImplementation((_url: string, options?: RequestInit) => { if (options?.method === 'PATCH') { current = { ...plant, ...JSON.parse(options.body as string) }; return Promise.resolve(Response.json({ plant: current })) } return Promise.resolve(Response.json({ plants: [current] })) }))
  render(<PlantsPage />)
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Ogled Dom' }))
  expect(await screen.findByRole('article', { name: 'Podatki elektrarne' })).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Uredi Dom' }))
  expect(screen.getByLabelText('Proizvajalec')).toHaveProperty('value', 'Solar')
  fireEvent.change(screen.getByLabelText('Proizvajalec'), { target: { value: 'Nov proizvajalec' } })
  await user.click(screen.getByRole('button', { name: 'Shrani elektrarno' }))
  expect(await screen.findByText('Elektrarna je shranjena.')).toBeTruthy()
  expect(await screen.findByText('Nov proizvajalec')).toBeTruthy()
})
it('direct information hash respects disabled server setting', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ settings: { revision: 1, recommendations: true, useful_information: false }, registry: [] })))
  render(<CustomerDashboardPage route="#lastnik/information" account={null} onAccountChange={() => {}} onLogout={() => {}} />)
  expect(await screen.findByRole('heading', { name: 'Funkcija trenutno ni na voljo' })).toBeTruthy()
  expect(screen.queryByText('Pogosta vprašanja')).toBeNull()
})
it('manager submits optional feature request and sees protected core functions', async () => {
  const fetchMock = vi.fn().mockImplementation((url: string) => Promise.resolve(Response.json(url.endsWith('/features') ? { settings: { revision: 0, recommendations: true, useful_information: true }, registry: [{ key: 'plants', label: 'Elektrarne', optional: false }, { key: 'recommendations', label: 'Priporočila', optional: true }] } : { changes: [], events: [] })))
  vi.stubGlobal('fetch', fetchMock)
  render(<FeatureControlsPage />)
  expect(await screen.findByText('Elektrarne: Vedno vklopljeno, zaščiteno')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Razlog'), { target: { value: 'Začasno skrijemo predloge.' } })
  await userEvent.setup().click(screen.getByLabelText('Predlagan vklop'))
  await userEvent.setup().click(screen.getByRole('button', { name: 'Oddaj zahtevo' }))
  expect(await screen.findByText('Zahteva je shranjena.')).toBeTruthy()
  expect(fetchMock).toHaveBeenCalledWith('/api/feature-changes', expect.objectContaining({ method: 'POST', body: JSON.stringify({ feature_key: 'recommendations', proposed_enabled: false, reason: 'Začasno skrijemo predloge.' }) }))
})
it('admin prepares with notes in an isolated preview without publish before approval', async () => {
  const change = { id: '7', feature_key: 'useful_information', proposed_enabled: false, reason: 'Test', base_revision: 0, state: 'requested', test_notes: null }
  const fetchMock = vi.fn().mockImplementation((url: string) => Promise.resolve(Response.json(url.endsWith('/features') ? { settings: { revision: 0, recommendations: true, useful_information: true }, registry: [] } : { changes: [change], events: [] })))
  vi.stubGlobal('fetch', fetchMock)
  render(<FeatureControlsPage administrator />)
  expect(await screen.findByRole('region', { name: 'Izoliran predogled' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Objavi odobreno spremembo' })).toBeNull()
  fireEvent.change(screen.getByLabelText('Opis preverjanja'), { target: { value: 'Predogled preverjen.' } })
  await userEvent.setup().click(screen.getByRole('button', { name: 'Pripravi spremembo' }))
  expect(fetchMock).toHaveBeenCalledWith('/api/feature-changes/7/prepare', expect.objectContaining({ method: 'POST', body: '{"test_notes":"Predogled preverjen."}' }))
})

it('administrator opens feature controls from the application navigation', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((url: string) => Promise.resolve(Response.json(url.endsWith('/features') ? { settings: { revision: 0, recommendations: true, useful_information: true }, registry: [] } : { accounts: [], changes: [], events: [] }))))
  render(<AdministrationPage account={{ id: '1', first_name: 'Admin', last_name: 'Test', email: 'admin@test.si', role: 'administrator', profile_image_data: null }} onLogout={() => {}} />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Funkcionalnosti' }))
  expect(await screen.findByRole('heading', { name: 'Funkcionalnosti' })).toBeTruthy()
  expect(await screen.findByText('Ni zahtev za spremembe.')).toBeTruthy()
})
