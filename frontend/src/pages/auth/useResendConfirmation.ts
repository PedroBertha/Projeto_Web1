import { useEffect, useState } from 'react'
import { resendConfirmation } from '../../api/auth'
import { ApiError } from '../../api/client'

export const RESEND_COOLDOWN_SECONDS = 60

// Reenvia o link de confirmação e segura o botão por um minuto entre envios.
export function useResendConfirmation(initialCooldown = 0) {
  const [cooldown, setCooldown] = useState(initialCooldown)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return

    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000)

    return () => clearTimeout(timer)
  }, [cooldown])

  async function resend(email: string) {
    setSending(true)
    setError(null)

    try {
      await resendConfirmation(email)
      setSent(true)
      setCooldown(RESEND_COOLDOWN_SECONDS)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Ocorreu um erro inesperado.',
      )
    } finally {
      setSending(false)
    }
  }

  return { cooldown, sending, sent, error, resend }
}
