import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { mockFetch, renderRoutes } from '../../test/render'
import { ResetPasswordPage } from '../reset-password/ResetPasswordPage'
import { ForgotPasswordPage } from './ForgotPasswordPage'

const TOKEN = 'a'.repeat(43)

describe('ForgotPasswordPage', () => {
  it('envia o e-mail e mostra a mesma resposta, exista ou não a conta', async () => {
    const fetch = mockFetch(202, { message: 'ok' })
    renderRoutes({ '/esqueci-senha': <ForgotPasswordPage /> }, '/esqueci-senha')

    const user = userEvent.setup()
    await user.type(screen.getByLabelText(/e-mail/i), ' PEDRO@exemplo.com ')
    await user.click(screen.getByRole('button', { name: 'Enviar link' }))

    expect(await screen.findByText('Confira seu e-mail')).toBeInTheDocument()
    expect(screen.getByText('pedro@exemplo.com')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /reenviar e-mail \(60 s\)/i }),
    ).toBeDisabled()
    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/forgot-password',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'pedro@exemplo.com' }),
      }),
    )
  })

  it('valida o e-mail sem chamar a API', async () => {
    const fetch = mockFetch(202, {})
    renderRoutes({ '/esqueci-senha': <ForgotPasswordPage /> }, '/esqueci-senha')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Enviar link' }))
    expect(screen.getByText('Informe seu e-mail.')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/e-mail/i), 'pedro')
    await user.click(screen.getByRole('button', { name: 'Enviar link' }))
    expect(screen.getByText('Informe um e-mail válido.')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('já vem com o e-mail digitado no login', () => {
    renderRoutes(
      { '/esqueci-senha': <ForgotPasswordPage /> },
      '/esqueci-senha',
      { email: 'pedro@exemplo.com' },
    )

    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('pedro@exemplo.com')
  })
})

describe('ResetPasswordPage', () => {
  const routes = {
    '/nova-senha': <ResetPasswordPage />,
    '/projetos': <p>Meus projetos</p>,
    '/esqueci-senha': <p>Pedir outro link</p>,
  }

  async function fill(password: string, confirm: string) {
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Nova senha'), password)
    await user.type(screen.getByLabelText('Repita a senha'), confirm)
    await user.click(screen.getByRole('button', { name: 'Salvar e entrar' }))

    return user
  }

  it('grava a nova senha e entra no app', async () => {
    const fetch = mockFetch(200, { user: { id: 1, name: 'Pedro' } })
    renderRoutes(routes, `/nova-senha?token=${TOKEN}`)

    await fill('nova-senha-123', 'nova-senha-123')

    expect(await screen.findByText('Meus projetos')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/reset-password',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ token: TOKEN, password: 'nova-senha-123' }),
      }),
    )
  })

  it('confere a senha curta e a repetição antes de enviar', async () => {
    const fetch = mockFetch(200, {})
    renderRoutes(routes, `/nova-senha?token=${TOKEN}`)

    await fill('curta', 'outra')

    expect(screen.getByText('Use pelo menos 8 caracteres.')).toBeInTheDocument()
    expect(screen.getByText('As senhas não são iguais.')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('oferece um novo link quando o token venceu', async () => {
    mockFetch(400, {
      error: { code: 'INVALID_OR_EXPIRED_TOKEN', message: 'x' },
    })
    renderRoutes(routes, `/nova-senha?token=${TOKEN}`)

    const user = await fill('nova-senha-123', 'nova-senha-123')

    expect(
      await screen.findByText('Link inválido ou vencido'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Pedir novo link' }))
    expect(screen.getByText('Pedir outro link')).toBeInTheDocument()
  })

  it('trata o link sem token como inválido, sem chamar a API', () => {
    const fetch = mockFetch(200, {})
    renderRoutes(routes, '/nova-senha')

    expect(screen.getByText('Link inválido ou vencido')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })
})
