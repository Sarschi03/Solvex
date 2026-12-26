import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RegisterPage from './RegisterPage'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('Registracija v dveh korakih', () => {
  it('najprej zahteva samo prijavne podatke in računa še ne ustvarja', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<RegisterPage />)
    expect(screen.queryByRole('textbox', { name: 'Ime' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'Naslov' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ustvari račun' })).toBeNull()
    const steps = within(screen.getByRole('list', { name: 'Koraki registracije' })).getAllByRole('listitem')
    expect(steps[0].getAttribute('aria-current')).toBe('step')
    expect(steps[1].getAttribute('aria-current')).toBeNull()
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('E-poštni naslov'), 'ana@test.si')
    await user.type(screen.getByLabelText('Geslo (vsaj 8 znakov)'), 'Password123!')
    await user.click(screen.getByRole('button', { name: 'Nadaljuj' }))
    expect(screen.getByRole('textbox', { name: 'Ime' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Ime'))
    expect(steps[0].getAttribute('aria-current')).toBeNull()
    expect(steps[1].getAttribute('aria-current')).toBe('step')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('ne nadaljuje z neveljavno e-pošto ali prekratkim geslom', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<RegisterPage />)
    const user = userEvent.setup()
    const email = screen.getByLabelText('E-poštni naslov')
    const password = screen.getByLabelText('Geslo (vsaj 8 znakov)')
    await user.type(email, 'ni-email')
    await user.type(password, 'kratko')
    await user.click(screen.getByRole('button', { name: 'Nadaljuj' }))
    expect(screen.queryByRole('textbox', { name: 'Ime' })).toBeNull()
    await user.clear(email)
    await user.type(email, 'ana@test.si')
    await user.click(screen.getByRole('button', { name: 'Nadaljuj' }))
    expect(screen.getByRole('button', { name: 'Nadaljuj' })).toBeTruthy()
    expect((password as HTMLInputElement).validationMessage).toContain('8 znakov')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('ohrani podatke ob vrnitvi in ob napaki ter pošlje zadnje prijavne podatke', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ message: 'E-pošta je že registrirana.' }, { status: 409 }))
    vi.stubGlobal('fetch', fetchMock)
    render(<RegisterPage />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('E-poštni naslov'), 'ana@test.si')
    await user.type(screen.getByLabelText('Geslo (vsaj 8 znakov)'), 'Password123!')
    await user.click(screen.getByRole('button', { name: 'Nadaljuj' }))
    for (const [label, value] of [['Ime', 'Ana'], ['Priimek', 'Novak'], ['Naslov', 'Test 1'], ['Poštna številka', '2000'], ['Kraj', 'Maribor']]) {
      await user.type(screen.getByLabelText(label, { exact: true }), value)
    }
    await user.click(screen.getByRole('button', { name: 'Nazaj' }))
    expect(screen.getByLabelText('Geslo (vsaj 8 znakov)')).toHaveProperty('value', 'Password123!')
    await user.clear(screen.getByLabelText('E-poštni naslov'))
    await user.type(screen.getByLabelText('E-poštni naslov'), 'nova@test.si')
    await user.click(screen.getByRole('button', { name: 'Nadaljuj' }))
    expect(screen.getByLabelText('Naslov')).toHaveProperty('value', 'Test 1')
    await user.click(screen.getByRole('button', { name: 'Ustvari račun' }))
    expect((await screen.findByRole('status')).textContent).toBe('E-pošta je že registrirana.')
    expect(screen.getByLabelText('Ime')).toHaveProperty('value', 'Ana')
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ email: 'nova@test.si', password: 'Password123!', address: 'Test 1' })
    expect(sessionStorage.length).toBe(0)
  })
})
