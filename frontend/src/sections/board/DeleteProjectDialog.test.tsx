import { ThemeProvider } from '@mui/material/styles'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '../../test/render'
import { theme } from '../../theme/theme'
import { DeleteProjectDialog } from './DeleteProjectDialog'

const project = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Trabalho final',
}

function renderDialog() {
  const onDeleted = vi.fn()
  const onClose = vi.fn()
  render(
    <ThemeProvider theme={theme}>
      <DeleteProjectDialog
        open
        project={project}
        onClose={onClose}
        onDeleted={onDeleted}
      />
    </ThemeProvider>,
  )
  return { onDeleted, onClose }
}

describe('Excluir projeto', () => {
  afterEach(() => vi.restoreAllMocks())

  it('só libera o botão depois de digitar o nome do projeto', async () => {
    renderDialog()
    const button = screen.getByRole('button', { name: 'Excluir projeto' })
    expect(button).toBeDisabled()

    await userEvent.type(screen.getByRole('textbox'), 'Trabalho')
    expect(button).toBeDisabled()

    await userEvent.type(screen.getByRole('textbox'), ' final')
    expect(button).toBeEnabled()
  })

  it('envia DELETE e avisa quando o projeto foi excluído', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(204))
    const { onDeleted } = renderDialog()

    await userEvent.type(screen.getByRole('textbox'), project.name)
    await userEvent.click(
      screen.getByRole('button', { name: 'Excluir projeto' }),
    )

    expect(onDeleted).toHaveBeenCalled()
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toContain(`/projects/${project.id}`)
    expect(init?.method).toBe('DELETE')
  })

  it('mostra o erro quando o servidor recusa', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(403, {
        error: {
          code: 'FORBIDDEN',
          message: 'Só o criador do projeto pode excluí-lo.',
        },
      }),
    )
    const { onDeleted } = renderDialog()

    await userEvent.type(screen.getByRole('textbox'), project.name)
    await userEvent.click(
      screen.getByRole('button', { name: 'Excluir projeto' }),
    )

    expect(
      await screen.findByText('Só o criador do projeto pode excluí-lo.'),
    ).toBeInTheDocument()
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
