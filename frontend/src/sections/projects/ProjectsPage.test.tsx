import { ThemeProvider } from '@mui/material/styles'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppShell } from '../../layout/AppShell'
import { RequireSession } from '../../session/SessionContext'
import { jsonResponse } from '../../test/render'
import { theme } from '../../theme/theme'
import { ProjectsPage } from './ProjectsPage'

const user = {
  id: 1,
  name: 'Pedro Bertha',
  username: 'pedro',
  email: 'pedro@exemplo.com',
  avatarUrl: null,
}

const project = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Trabalho final',
  description: 'Quadro Kanban',
  dueDate: null,
  updatedAt: new Date().toISOString(),
  myRole: 'ADMIN',
  memberCount: 1,
  taskCount: 4,
  doneCount: 1,
  members: [{ id: 1, name: 'Pedro Bertha', avatarUrl: null }],
}

function mockApi(responses: Record<string, () => Response>) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input, init) => {
      const make =
        responses[`${init?.method ?? 'GET'} ${String(input)}`] ??
        responses[String(input)]

      return make ? make() : jsonResponse(404, {})
    })
}

// Mesma estrutura de rotas do App: sessão, moldura e a tela de projetos.
function renderProjects() {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={['/projetos']}>
        <Routes>
          <Route path="/login" element={<p>Tela de login</p>} />
          <Route element={<RequireSession />}>
            <Route element={<AppShell />}>
              <Route path="/projetos" element={<ProjectsPage />} />
              <Route path="/projetos/:id" element={<p>Quadro aberto</p>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('Tela de projetos', () => {
  it('manda para o login quando não há sessão', async () => {
    mockApi({
      '/api/auth/me': () =>
        jsonResponse(401, {
          error: { code: 'UNAUTHENTICATED', message: 'Entre.' },
        }),
    })
    renderProjects()

    expect(await screen.findByText('Tela de login')).toBeInTheDocument()
  })

  it('lista os projetos do usuário com o progresso', async () => {
    mockApi({
      '/api/auth/me': () => jsonResponse(200, { user }),
      '/api/projects': () => jsonResponse(200, { projects: [project] }),
    })
    renderProjects()

    const main = await screen.findByRole('main')
    expect(
      await within(main).findByRole('link', { name: /Trabalho final/ }),
    ).toHaveAttribute('href', `/projetos/${project.id}`)
    expect(screen.getByText('1 de 4 concluídas')).toBeInTheDocument()
    expect(
      screen.getByText('1 projeto em que você participa'),
    ).toBeInTheDocument()
  })

  it('ensina a criar o primeiro projeto quando a lista está vazia', async () => {
    mockApi({
      '/api/auth/me': () => jsonResponse(200, { user }),
      '/api/projects': () => jsonResponse(200, { projects: [] }),
    })
    renderProjects()

    expect(
      await screen.findByRole('button', { name: 'Criar projeto' }),
    ).toBeInTheDocument()
  })

  it('convida os e-mails listados em chips ao criar o projeto', async () => {
    const created = { ...project, id: '01a240d1-0000-7000-8000-000000000001' }
    const fetch = mockApi({
      '/api/auth/me': () => jsonResponse(200, { user }),
      'GET /api/projects': () => jsonResponse(200, { projects: [] }),
      'POST /api/projects': () => jsonResponse(201, { project: created }),
      [`POST /api/projects/${created.id}/invitations`]: () =>
        jsonResponse(201, { invitation: {} }),
    })
    renderProjects()
    const userEv = userEvent.setup()

    await userEv.click(
      await screen.findByRole('button', { name: 'Novo projeto' }),
    )
    await userEv.type(screen.getByLabelText('Nome'), 'Projeto novo')
    const emailField = screen.getByLabelText(/convidar pessoas/i)
    await userEv.type(emailField, 'Ana@Exemplo.com{Enter}nao-e-email{Enter}')

    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument()
    expect(screen.getByText(/não parece um e-mail válido/)).toBeInTheDocument()

    await userEv.clear(emailField)
    await userEv.type(emailField, 'bruno@exemplo.com, pedro@exemplo.com,')
    expect(screen.getByText('bruno@exemplo.com')).toBeInTheDocument()
    expect(
      screen.getByText(/já entra no projeto como administrador/),
    ).toBeInTheDocument()

    await userEv.click(screen.getByRole('button', { name: 'Criar e convidar' }))

    expect(await screen.findByText('Quadro aberto')).toBeInTheDocument()
    const invites = fetch.mock.calls
      .filter(
        ([url, init]) =>
          init?.method === 'POST' && String(url).endsWith('/invitations'),
      )
      .map(([, init]) => init?.body)
    expect(invites).toEqual([
      JSON.stringify({ email: 'ana@exemplo.com' }),
      JSON.stringify({ email: 'bruno@exemplo.com' }),
    ])
  })

  it('mostra os convites recebidos e entra no projeto ao aceitar', async () => {
    const invitation = {
      id: '0192f1a0-7c3e-7d4b-9a1e-3f2b1c0d9e8f',
      role: 'MEMBER',
      expiresAt: '2026-12-11T00:00:00.000Z',
      createdAt: '2026-12-04T00:00:00.000Z',
      project: { id: project.id, name: 'Projeto da Ana' },
      invitedBy: { name: 'Ana Souza' },
    }
    const fetch = mockApi({
      '/api/auth/me': () => jsonResponse(200, { user }),
      '/api/projects': () => jsonResponse(200, { projects: [] }),
      '/api/users/me/invitations': () =>
        jsonResponse(200, { invitations: [invitation] }),
      [`POST /api/users/me/invitations/${invitation.id}/accept`]: () =>
        jsonResponse(200, { projectId: project.id }),
    })
    renderProjects()

    expect(
      await screen.findByText(/Ana Souza convidou você para/),
    ).toBeInTheDocument()
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Aceitar' }))

    expect(await screen.findByText('Quadro aberto')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      `/api/users/me/invitations/${invitation.id}/accept`,
      expect.objectContaining({ method: 'POST' }),
    )
  })
})
