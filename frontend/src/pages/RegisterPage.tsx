import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useRegistration } from '../hooks/useRegistration'
import { LoginMosaic } from '../components/LoginMosaic'
import solarTeamPhoto from '../assets/solar-team.jpg'
import './LoginPage.css'
import type { AccountRole } from '../types'

export default function RegisterPage({ role = 'customer' }: { role?: Exclude<AccountRole,'administrator'> }) {
  const { notice, isSubmitting, registered, register } = useRegistration(role)
  const [step, setStep] = useState<1 | 2>(1)
  const credentials = useRef({ email: '', password: '' })
  const emailInput = useRef<HTMLInputElement>(null)
  const firstNameInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (step === 2) firstNameInput.current?.focus()
    else emailInput.current?.focus()
  }, [step])

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return
    if (step === 1) {
      const form = event.currentTarget
      const data = new FormData(form)
      const password = String(data.get('password') ?? '')
      const passwordInput = form.elements.namedItem('password') as HTMLInputElement
      passwordInput.setCustomValidity(password.length < 8 ? 'Geslo mora vsebovati vsaj 8 znakov.' : '')
      if (!form.reportValidity()) return
      credentials.current = { email: String(data.get('email') ?? '').trim(), password }
      setStep(2)
      return
    }
    if (await register(event, credentials.current)) credentials.current = { email: '', password: '' }
  }
  return (
    <main className="login-page registration-page">
      <section className="login-panel" aria-labelledby="registration-title">
        <div className="login-panel-content">
          <h1 id="registration-title">Registracija</h1>
          <p className="login-intro">Ustvari račun: {{ customer: 'lastnik sončne elektrarne', employee: 'serviser', manager: 'vodja servisa' }[role]}.</p>
          <div className="registration-content">
            <nav className="registration-roles" aria-label="Vrsta registracije">
              <a href="#registracija/lastnik" aria-current={role === 'customer' ? 'page' : undefined}>Lastnik</a>
              <a href="#registracija/serviser" aria-current={role === 'employee' ? 'page' : undefined}>Serviser</a>
              <a href="#registracija/vodja" aria-current={role === 'manager' ? 'page' : undefined}>Vodja servisa</a>
            </nav>
            {!registered && (
              <form className="auth-form login-form registration-form" onSubmit={submit}>
                <fieldset className="registration-fields registration-wide" hidden={step !== 1} disabled={step !== 1 || isSubmitting}>
                  <legend className="visually-hidden">Prijavni podatki</legend>
                  <div className="field registration-wide"><label htmlFor="registerEmail">E-poštni naslov</label>
                    <input ref={emailInput} id="registerEmail" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
                  <div className="field registration-wide"><label htmlFor="registerPassword">Geslo (vsaj 8 znakov)</label>
                    <input id="registerPassword" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required onInput={event => event.currentTarget.setCustomValidity('')} /></div>
                </fieldset>
                <fieldset className="registration-fields registration-wide" hidden={step !== 2} disabled={step !== 2 || isSubmitting}>
                  <legend className="visually-hidden">Osebni in kontaktni podatki</legend>
                  <div className="field"><label htmlFor="firstName">Ime</label>
                    <input ref={firstNameInput} id="firstName" name="firstName" autoComplete="given-name" maxLength={100} required /></div>
                  <div className="field"><label htmlFor="lastName">Priimek</label>
                    <input id="lastName" name="lastName" autoComplete="family-name" maxLength={100} required /></div>
                  {role === 'customer' ? <>
                    <div className="field registration-wide"><label htmlFor="address">Naslov</label>
                      <input id="address" name="address" autoComplete="street-address" required /></div>
                    <div className="field"><label htmlFor="postalCode">Poštna številka</label>
                      <input id="postalCode" name="postalCode" inputMode="numeric" pattern="[0-9]+" autoComplete="postal-code" maxLength={20} required /></div>
                    <div className="field"><label htmlFor="city">Kraj</label>
                      <input id="city" name="city" autoComplete="address-level2" maxLength={100} required /></div>
                  </> : <>
                    <div className="field registration-wide"><label htmlFor="phone">Telefon</label>
                      <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={30} required /></div>
                    {role === 'employee' && <div className="field registration-wide"><label htmlFor="serviceType">Področje dela</label>
                      <select id="serviceType" name="serviceType" required defaultValue="electrical">
                        <option value="electrical">Elektro servis</option><option value="cleaning">Čiščenje</option><option value="installer">Montaža</option>
                      </select></div>}
                  </>}
                </fieldset>
                <ol className="registration-progress registration-wide" aria-label="Koraki registracije">
                  <li aria-current={step === 1 ? 'step' : undefined}><span className="visually-hidden">Prijavni podatki</span></li>
                  <li aria-current={step === 2 ? 'step' : undefined}><span className="visually-hidden">Osebni podatki</span></li>
                </ol>
                {step === 1 ? <button className="submit-button registration-wide" type="submit">Nadaljuj</button> : <div className="registration-actions registration-wide">
                  <button className="registration-back" type="button" disabled={isSubmitting} onClick={() => setStep(1)}>Nazaj</button>
                  <button className="submit-button" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Ustvarjanje računa ...' : 'Ustvari račun'}
                  </button>
                </div>}
              </form>
            )}
            {notice && <p className="form-notice" role="status">{notice}</p>}
            <p className="login-note">Že imaš račun? <a href="#prijava">Prijava</a></p>
          </div>
        </div>
      </section>
      <LoginMosaic animate photo={solarTeamPhoto} photoLabel="Servisna ekipa ob sončnih panelih" />
    </main>
  )
}
