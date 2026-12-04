import { ThemeProvider } from '@mui/material/styles'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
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
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const make = responses[String(input)]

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
})
