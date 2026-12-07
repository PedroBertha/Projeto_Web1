import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { mockFetch, renderRoutes } from '../../test/render'
import { CheckEmailPage } from '../check-email/CheckEmailPage'
import { RegisterPage } from './RegisterPage'

function renderRegister() {
  return renderRoutes(
    {
      '/cadastro': <RegisterPage />,
      '/verifique-seu-email': <CheckEmailPage />,
    },
    '/cadastro',
  )
}

async function fill(
  values: Partial<Record<'Nome' | 'Usuário' | 'E-mail' | 'Senha', string>>,
) {
  const user = userEvent.setup()

  for (const [label, value] of Object.entries(values)) {
    await user.type(screen.getByLabelText(new RegExp(`^${label}`)), value)
  }

  await user.click(screen.getByRole('button', { name: 'Criar conta' }))
}

const VALID = {
  Nome: ' Pedro Henrique ',
  Usuário: 'PedroHB',
  'E-mail': 'Pedro@Exemplo.com',
  Senha: 'segredo123',
}

describe('RegisterPage', () => {
  it('cria a conta e mostra a tela de confirmar o e-mail', async () => {
    const fetch = mockFetch(201, { user: { id: 1 }, message: 'ok' })
    renderRegister()

    await fill(VALID)

    expect(await screen.findByText('Confira seu e-mail')).toBeInTheDocument()
    expect(screen.getByText('pedro@exemplo.com')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        body: JSON.stringify({
          name: 'Pedro Henrique',
          username: 'pedrohb',
          email: 'pedro@exemplo.com',
          password: 'segredo123',
        }),
      }),
    )
  })

  it('valida os campos antes de enviar', async () => {
    const fetch = mockFetch(201, {})
    renderRegister()

    await fill({
      Nome: 'P',
      Usuário: 'pe dro',
      'E-mail': 'pedro@',
      Senha: '123',
    })

    expect(screen.getByText('Informe seu nome.')).toBeInTheDocument()
    expect(screen.getByText(/de 3 a 30 caracteres/i)).toBeInTheDocument()
    expect(screen.getByText('Informe um e-mail válido.')).toBeInTheDocument()
    expect(screen.getByText('Use pelo menos 8 caracteres.')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('mostra no campo quando o e-mail já tem conta', async () => {
    mockFetch(409, {
      error: { code: 'EMAIL_ALREADY_REGISTERED', message: 'x' },
    })
    renderRegister()

    await fill(VALID)

    expect(
      await screen.findByText('Já existe uma conta com este e-mail.'),
    ).toBeInTheDocument()
  })

  it('mostra no campo quando o usuário já está em uso', async () => {
    mockFetch(409, { error: { code: 'USERNAME_ALREADY_TAKEN', message: 'x' } })
    renderRegister()

    await fill(VALID)

    expect(
      await screen.findByText('Este nome de usuário já está em uso.'),
    ).toBeInTheDocument()
  })
})
