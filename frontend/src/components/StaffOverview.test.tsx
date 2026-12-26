import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

vi.mock('@google/model-viewer', () => ({}))

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function openDashboard(role: 'manager' | 'employee', data: object) {
  localStorage.setItem('solvex:session', 'true')
  const account = { id: '1', first_name: 'Eva', last_name: 'Test', role, email: 'eva@example.com' }
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(
    url.endsWith('/auth/me') ? { account } : data,
  )))
  render(<App />)
}

it('vodja iz hitrega dostopa odpre pregled ekipe', async () => {
  const user = userEvent.setup()
  openDashboard('manager', {
    overview: { active_services: 2, pending_requests: 1, employees: 0, submitted_reports: 0 },
    employees: [],
  })
  expect(await screen.findByText('Odprti zahtevki')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Odpri koledar/ })).toBeNull()
  expect(screen.getByRole('button', { name: 'Koledar' })).toBeTruthy()
  await user.click(screen.getByRole('button', { name: /Preveri ekipo/ }))
  expect(await screen.findByRole('heading', { name: 'Serviserji' })).toBeTruthy()
  expect(await screen.findByText('Za zdaj ni podatkov.')).toBeTruthy()
})

it('vodja vidi fotografijo serviserja ali vzorčno fotografijo', async () => {
  const user = userEvent.setup()
  const person = { first_name: 'Eva', last_name: 'Test', service_type: 'installer', active_services: 1, email: 'eva@example.com' }
  openDashboard('manager', { employees: [
    { ...person, id: '1', profile_image_data: '/eva.png' },
    { ...person, id: '2', first_name: 'Tim', profile_image_data: null },
  ] })
  await user.click(await screen.findByRole('button', { name: 'Serviserji' }))
  expect((await screen.findByRole('img', { name: 'Eva Test' })).getAttribute('src')).toBe('/eva.png')
  expect(screen.getByRole('img', { name: 'Vzorčna fotografija: Tim Test' }).getAttribute('src')).toContain('portrait-2.jpg')
})

it('tedenski pregled šteje samo aktivne termine od danes do vključno šestega naslednjega dne', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 29, 9))
  const services = ['scheduled', 'completed', 'cancelled', 'scheduled', 'scheduled', 'planned'].map((status, i) => ({
    id: String(i), status, service_type: 'electrical', urgency: 'nujno', solar_plant_name: `Elektrarna ${i}`,
    scheduled_at: i === 5 ? null : new Date(2026, 11, 29 + [0, 0, 0, 6, 7][i], 12).toISOString(),
  }))
  openDashboard('employee', { services })
  const bars = await screen.findAllByRole('img', { name: /Število terminov/ })
  expect(screen.getByRole('heading', { name: /Dobro jutro Eva,\s*kakšna je tvoja energija danes\?/ })).toBeTruthy()
  expect(screen.queryByText('Nujno')).toBeNull()
  expect(bars).toHaveLength(7)
  expect(screen.getAllByRole('img', { name: /Število terminov: 1$/ })).toEqual([bars[0], bars[6]])
  expect(screen.getAllByRole('img', { name: /Število terminov: 0$/ })).toHaveLength(5)
})
