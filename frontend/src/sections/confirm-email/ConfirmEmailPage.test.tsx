import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { jsonResponse, mockFetch, renderRoutes } from '../../test/render'
import { CheckEmailPage } from '../check-email/CheckEmailPage'
import { ConfirmEmailPage } from './ConfirmEmailPage'

const TOKEN = 'a'.repeat(43)

describe('ConfirmEmailPage', () => {
  it('confirma o e-mail pelo token do link', async () => {
    const fetch = mockFetch(200, { user: { id: 1, name: 'Pedro Henrique' } })
    renderRoutes(
      { '/confirmar-email': <ConfirmEmailPage /> },
      `/confirmar-email?token=${TOKEN}`,
    )

    expect(await screen.findByText('E-mail confirmado')).toBeInTheDocument()
    expect(screen.getByText(/tudo certo, pedro/i)).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/confirm-email',
      expect.objectContaining({ body: JSON.stringify({ token: TOKEN }) }),
    )
  })

  it('oferece um novo link quando o token venceu', async () => {
    const fetch = mockFetch(400, {
      error: { code: 'INVALID_OR_EXPIRED_TOKEN', message: 'x' },
    })
    renderRoutes(
      { '/confirmar-email': <ConfirmEmailPage /> },
      `/confirmar-email?token=${'b'.repeat(43)}`,
    )

    expect(
      await screen.findByText('Link inválido ou vencido'),
    ).toBeInTheDocument()

    fetch.mockResolvedValue(jsonResponse(202, { message: 'ok' }))
    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/e-mail/i), 'pedro@exemplo.com')
    await user.click(screen.getByRole('button', { name: 'Enviar novo link' }))

    expect(
      await screen.findByText(/um novo link chega em instantes/i),
    ).toBeInTheDocument()
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/auth/resend-confirmation',
      expect.objectContaining({
        body: JSON.stringify({ email: 'pedro@exemplo.com' }),
      }),
    )
  })

  it('trata o link sem token como inválido, sem chamar a API', () => {
    const fetch = mockFetch(200, {})
    renderRoutes(
      { '/confirmar-email': <ConfirmEmailPage /> },
      '/confirmar-email',
    )

    expect(screen.getByText('Link inválido ou vencido')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('CheckEmailPage', () => {
  it('segura o reenvio por um minuto depois do cadastro', () => {
    renderRoutes(
      { '/verifique-seu-email': <CheckEmailPage /> },
      '/verifique-seu-email',
      {
        email: 'pedro@exemplo.com',
      },
    )

    expect(
      screen.getByRole('button', { name: /reenviar e-mail \(60 s\)/i }),
    ).toBeDisabled()
  })

  it('volta para o login quando aberta sem vir do cadastro', () => {
    renderRoutes(
      { '/verifique-seu-email': <CheckEmailPage />, '/login': <p>Login</p> },
      '/verifique-seu-email',
    )

    expect(screen.getByText('Login')).toBeInTheDocument()
  })
})
