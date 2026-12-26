import { useRef, useState, type SubmitEvent } from 'react'
import { apiBase } from '../lib/api'
import type { AccountRole } from '../types'

export function useRegistration(role: Exclude<AccountRole, 'administrator'> = 'customer') {
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [registered, setRegistered] = useState(false)
  const inFlight = useRef(false)

  async function register(event: SubmitEvent<HTMLFormElement>, credentials: { email: string; password: string }) {
    event.preventDefault()
    if (inFlight.current) return false
    const form = event.currentTarget
    const body = { ...Object.fromEntries(new FormData(form)), ...credentials }
    inFlight.current = true
    setNotice('')
    setIsSubmitting(true)
    try {
      const endpoint = { customer: 'customers', employee: 'employees', manager: 'managers' }[role]
      const response = await fetch(`${apiBase}/${endpoint}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = (await response.json().catch(() => ({}))) as { message?: string; customer?: { id: string }; account?: { id: string } }
      if (!response.ok || !(result.account?.id || result.customer?.id)) {
        setNotice(result.message ?? 'Registracija ni uspela. Poskusi znova.')
        return false
      }
      form.reset()
      setRegistered(true)
      const label = { customer: 'Lastnik', employee: 'Zaposleni', manager: 'Vodja servisa' }[role]
      setNotice(`Račun je ustvarjen (${label}). Prijavi se z e-pošto in geslom.`)
      return true
    } catch {
      setNotice('Backend trenutno ni dosegljiv. Poskusi znova.')
      return false
    } finally {
      inFlight.current = false
      setIsSubmitting(false)
    }
  }
  return { notice, isSubmitting, registered, register }
}
