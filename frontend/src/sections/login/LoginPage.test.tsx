import { ThemeProvider } from '@mui/material/styles'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { theme } from '../../theme/theme'
import { LoginPage } from './LoginPage'

function renderLogin(path = '/login') {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Página inicial</p>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

function mockFetch(status: number, body?: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

async function fillAndSubmit(login: string, password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/e-mail ou usuário/i), login)
  await user.type(screen.getByLabelText(/^senha/i), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))

  return user
}

describe('LoginPage', () => {
  it('envia login e senha e vai para a página inicial', async () => {
    const fetch = mockFetch(200, { user: { id: 1 } })
    renderLogin()

    await fillAndSubmit(' pedro@exemplo.com ', 'segredo123')

    expect(await screen.findByText('Página inicial')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          login: 'pedro@exemplo.com',
          password: 'segredo123',
        }),
      }),
    )
  })

  it('pede os campos vazios sem chamar a API', async () => {
    const fetch = mockFetch(200, {})
    renderLogin()

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Entrar' }))

    expect(
      screen.getByText('Informe seu e-mail ou usuário.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('mostra erro de credenciais e limpa a senha', async () => {
    mockFetch(401, { error: { code: 'INVALID_CREDENTIALS', message: 'x' } })
    renderLogin()

    await fillAndSubmit('pedro', 'errada')

    expect(
      await screen.findByText('E-mail, usuário ou senha incorretos.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^senha/i)).toHaveValue('')
  })

  it('oferece reenviar a confirmação quando o e-mail não foi confirmado', async () => {
    const fetch = mockFetch(403, {
      error: { code: 'EMAIL_NOT_VERIFIED', message: 'x' },
    })
    renderLogin()

    const user = await fillAndSubmit('pedro@exemplo.com', 'segredo123')
    await screen.findByText(/confirme seu e-mail antes de entrar/i)

    fetch.mockResolvedValue(
      new Response(JSON.stringify({ message: 'ok' }), { status: 202 }),
    )
    await user.click(screen.getByRole('button', { name: 'Reenviar' }))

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

  it('avisa quando o servidor não responde', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('Failed to fetch'),
    )
    renderLogin()

    await fillAndSubmit('pedro', 'segredo123')

    expect(
      await screen.findByText(/não foi possível falar com o servidor/i),
    ).toBeInTheDocument()
  })

  it('mostra o erro que volta do login com Google', () => {
    renderLogin('/login?erro=google_cancelado')

    expect(
      screen.getByText('O login com Google foi cancelado.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /entrar com google/i }),
    ).toHaveAttribute('href', '/api/auth/google')
  })

  it('desativa o botão enquanto envia', async () => {
    let resolve!: (value: Response) => void
    vi.spyOn(globalThis, 'fetch').mockReturnValue(
      new Promise((r) => (resolve = r)),
    )
    renderLogin()

    await fillAndSubmit('pedro', 'segredo123')

    expect(screen.getByRole('button', { name: 'Entrando…' })).toBeDisabled()
    resolve(new Response(JSON.stringify({ user: {} }), { status: 200 }))
    await waitFor(() =>
      expect(screen.getByText('Página inicial')).toBeInTheDocument(),
    )
  })

  it('avisa em vez de abrir página em branco quando a API não responde ao Google', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('', { status: 502 }),
    )
    renderLogin()

    await userEvent
      .setup()
      .click(screen.getByRole('link', { name: /entrar com google/i }))

    expect(
      await screen.findByText(/confira se a api está rodando/i),
    ).toBeInTheDocument()
  })

  it('mostra a mensagem da API quando o Google não está configurado', async () => {
    mockFetch(503, {
      error: {
        code: 'GOOGLE_LOGIN_NOT_CONFIGURED',
        message: 'Google desligado.',
      },
    })
    renderLogin()

    await userEvent
      .setup()
      .click(screen.getByRole('link', { name: /entrar com google/i }))

    expect(await screen.findByText('Google desligado.')).toBeInTheDocument()
  })

  it('segue para o Google quando a API redireciona', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 302 }),
    )
    renderLogin()

    await userEvent
      .setup()
      .click(screen.getByRole('link', { name: /entrar com google/i }))

    await waitFor(() => expect(assign).toHaveBeenCalledWith('/api/auth/google'))
    vi.unstubAllGlobals()
  })
})
