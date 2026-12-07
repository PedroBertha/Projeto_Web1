import { ThemeProvider } from '@mui/material/styles'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AppShell } from '../../layout/AppShell'
import { RequireSession } from '../../session/SessionContext'
import { jsonResponse } from '../../test/render'
import { theme } from '../../theme/theme'
import { ProfilePage } from './ProfilePage'

const me = {
  id: 1,
  name: 'Pedro Bertha',
  username: 'pedro',
  email: 'pedro@exemplo.com',
  avatarUrl: null as string | null,
  emailVerifiedAt: '2026-12-01T12:00:00.000Z',
  hasPassword: true,
  googleLinked: false,
  createdAt: '2026-12-01T12:00:00.000Z',
}

type Handler = (init?: RequestInit) => Response

function mockApi(responses: Record<string, Handler>) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input, init) => {
      const make = responses[`${init?.method ?? 'GET'} ${String(input)}`]

      return make ? make(init) : jsonResponse(404, {})
    })
}

const base = (user = me): Record<string, Handler> => ({
  'GET /api/auth/me': () => jsonResponse(200, { user }),
  'GET /api/projects': () => jsonResponse(200, { projects: [] }),
})

function renderProfile() {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={['/perfil']}>
        <Routes>
          <Route path="/login" element={<p>Tela de login</p>} />
          <Route element={<RequireSession />}>
            <Route element={<AppShell />}>
              <Route path="/perfil" element={<ProfilePage />} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

const accountCard = () => screen.getByRole('region', { name: 'Dados da conta' })

describe('ProfilePage', () => {
  it('mostra os dados da conta com o e-mail só para leitura', async () => {
    mockApi(base())
    renderProfile()

    expect(
      await screen.findByRole('heading', { name: 'Perfil' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveValue('Pedro Bertha')
    expect(screen.getByLabelText('Usuário')).toHaveValue('pedro')
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('readonly')
    expect(
      screen.getByRole('button', { name: 'Salvar alterações' }),
    ).toBeDisabled()
  })

  it('salva nome e usuário e atualiza o menu lateral', async () => {
    const fetch = mockApi({
      ...base(),
      'PATCH /api/users/me': () =>
        jsonResponse(200, {
          user: { ...me, name: 'Pedro H. Bertha', username: 'pedro.hb' },
        }),
    })
    renderProfile()

    const user = userEvent.setup()
    const name = await screen.findByLabelText('Nome')
    await user.clear(name)
    await user.type(name, ' Pedro H. Bertha ')
    await user.clear(screen.getByLabelText('Usuário'))
    await user.type(screen.getByLabelText('Usuário'), 'Pedro.HB')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    expect(await screen.findByText('Perfil atualizado.')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/api/users/me',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ name: 'Pedro H. Bertha', username: 'pedro.hb' }),
      }),
    )
    expect(
      within(
        screen.getByRole('button', { name: 'Abrir menu da conta' }),
      ).getByText('@pedro.hb'),
    ).toBeInTheDocument()
  })

  it('envia a foto de perfil e atualiza o avatar', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:previa')
    URL.revokeObjectURL = vi.fn()
    const avatarUrl = '/api/users/avatars/0192f1a0-7c3e-7d4b-9a1e-3f2b1c0d9e8f'
    const fetch = mockApi({
      ...base(),
      'POST /api/users/me/avatar': () =>
        jsonResponse(200, { user: { ...me, avatarUrl } }),
    })
    renderProfile()

    const file = new File(['png'], 'eu.png', { type: 'image/png' })
    await screen.findByRole('heading', { name: 'Perfil' })
    await userEvent.upload(screen.getByTestId('avatar-input'), file)

    expect(await screen.findByText('Foto atualizada.')).toBeInTheDocument()
    const [, init] = fetch.mock.calls.find(
      ([url]) => url === '/api/users/me/avatar',
    )!
    expect(init?.method).toBe('POST')
    expect((init?.body as FormData).get('file')).toBe(file)
    expect(
      within(accountCard()).getByRole('button', { name: 'Remover' }),
    ).toBeInTheDocument()
  })

  it('remove a foto de perfil', async () => {
    mockApi({
      ...base({ ...me, avatarUrl: '/api/users/avatars/x' }),
      'DELETE /api/users/me/avatar': () =>
        jsonResponse(200, { user: { ...me, avatarUrl: null } }),
    })
    renderProfile()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Remover' }))

    expect(await screen.findByText('Foto removida.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remover' })).toBeNull()
  })

  it('mostra no campo o usuário já usado', async () => {
    mockApi({
      ...base(),
      'PATCH /api/users/me': () =>
        jsonResponse(409, {
          error: { code: 'USERNAME_ALREADY_TAKEN', message: 'x' },
        }),
    })
    renderProfile()

    const user = userEvent.setup()
    const username = await screen.findByLabelText('Usuário')
    await user.clear(username)
    await user.type(username, 'ana')
    await user.click(
      within(accountCard()).getByRole('button', { name: 'Salvar alterações' }),
    )

    expect(
      await screen.findByText('Este nome de usuário já está em uso.'),
    ).toBeInTheDocument()
  })

  it('troca a senha pedindo a senha atual', async () => {
    const fetch = mockApi({
      ...base(),
      'PATCH /api/users/me/password': () => new Response(null, { status: 204 }),
    })
    renderProfile()

    const user = userEvent.setup()
    await user.click(
      await screen.findByRole('button', { name: 'Trocar senha' }),
    )
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Senha atual'), 'antiga-123')
    await user.type(
      within(dialog).getByLabelText('Nova senha'),
      'nova-senha-123',
    )
    await user.type(
      within(dialog).getByLabelText('Repita a nova senha'),
      'nova-senha-123',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Trocar senha' }),
    )

    expect(await screen.findByText('Senha trocada.')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/api/users/me/password',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: 'antiga-123',
          newPassword: 'nova-senha-123',
        }),
      }),
    )
  })

  it('avisa quando a senha atual está errada', async () => {
    mockApi({
      ...base(),
      'PATCH /api/users/me/password': () =>
        jsonResponse(400, {
          error: { code: 'INVALID_CURRENT_PASSWORD', message: 'x' },
        }),
    })
    renderProfile()

    const user = userEvent.setup()
    await user.click(
      await screen.findByRole('button', { name: 'Trocar senha' }),
    )
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Senha atual'), 'errada-123')
    await user.type(
      within(dialog).getByLabelText('Nova senha'),
      'nova-senha-123',
    )
    await user.type(
      within(dialog).getByLabelText('Repita a nova senha'),
      'nova-senha-123',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Trocar senha' }),
    )

    expect(
      await within(dialog).findByText('A senha atual está incorreta.'),
    ).toBeInTheDocument()
  })

  it('conta do Google sem senha recebe o link para criar uma', async () => {
    const fetch = mockApi({
      ...base({ ...me, hasPassword: false, googleLinked: true }),
      'POST /api/auth/forgot-password': () =>
        jsonResponse(202, { message: 'ok' }),
    })
    renderProfile()

    expect(await screen.findByText('Google conectado')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Criar senha' }))

    expect(
      await screen.findByText(/link enviado para pedro@exemplo.com/i),
    ).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/forgot-password',
      expect.objectContaining({
        body: JSON.stringify({ email: 'pedro@exemplo.com' }),
      }),
    )
  })

  it('sai da conta', async () => {
    mockApi({
      ...base(),
      'POST /api/auth/logout': () => new Response(null, { status: 204 }),
    })
    renderProfile()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Sair' }))

    expect(await screen.findByText('Tela de login')).toBeInTheDocument()
  })
})
