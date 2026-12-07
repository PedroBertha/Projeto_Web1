import { useState, type MouseEvent } from 'react'
import { GOOGLE_LOGIN_URL } from '../../api/auth'

const OFFLINE_MESSAGE =
  'Não foi possível falar com o servidor. Confira se a API está rodando e tente de novo.'

// Antes de sair do app, confere se a API responde ao login com Google. Sem
// isso, com a API fora do ar, o navegador abriria uma página em branco
// (o proxy do Vite devolve 502 sem corpo).
export function useGoogleLogin() {
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick(event: MouseEvent<HTMLElement>) {
    event.preventDefault()
    setChecking(true)
    setError(null)

    try {
      const response = await fetch(GOOGLE_LOGIN_URL, {
        redirect: 'manual',
        credentials: 'same-origin',
      })

      // Resposta de redirecionamento: a API está pronta para mandar ao Google.
      if (response.type === 'opaqueredirect' || response.status === 302) {
        window.location.assign(GOOGLE_LOGIN_URL)
        return
      }

      const data = (await response.json().catch(() => null)) as {
        error?: { message?: string }
      } | null
      setError(data?.error?.message ?? OFFLINE_MESSAGE)
    } catch {
      setError(OFFLINE_MESSAGE)
    }

    setChecking(false)
  }

  return { checking, error, handleClick }
}
