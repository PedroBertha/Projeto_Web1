import { ThemeProvider } from '@mui/material/styles'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '../../api/projects'
import { jsonResponse } from '../../test/render'
import { theme } from '../../theme/theme'
import { TaskDrawer } from './TaskDrawer'

const projectId = '550e8400-e29b-41d4-a716-446655440000'
const task: Task = {
  id: '0192f1a0-7c3e-7d4b-9a1e-3f2b1c0d9e91',
  columnId: 'c1',
  title: 'Criar tela de login',
  description: '',
  priority: 'MEDIUM',
  position: 'a0',
  startDate: null,
  dueDate: null,
  completedAt: null,
  createdById: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  assignee: null,
}
const base = `/api/projects/${projectId}/tasks/${task.id}/attachments`

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:previa')
  URL.revokeObjectURL = vi.fn()
})

function renderDrawer() {
  const onSave = vi.fn(async () => true)
  const onClose = vi.fn()
  render(
    <ThemeProvider theme={theme}>
      <TaskDrawer
        projectId={projectId}
        task={task}
        columns={[
          { id: 'c1', name: 'A fazer', status: 'TODO', position: 'a0' },
        ]}
        members={[]}
        myUserId={1}
        canEditAny
        canAssign
        canMove
        canDelete
        canUploadAttachments
        isAdmin
        onClose={onClose}
        onSave={onSave}
        onMove={vi.fn()}
        onDelete={vi.fn()}
      />
    </ThemeProvider>,
  )

  return { onSave, onClose }
}

describe('TaskDrawer', () => {
  it('anexar um arquivo não salva nem fecha a tarefa', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input, init) => {
        const key = `${init?.method ?? 'GET'} ${String(input)}`

        if (key === `GET ${base}`) return jsonResponse(200, { attachments: [] })

        if (key === `POST ${base}`)
          return jsonResponse(201, {
            attachment: {
              id: 'a1',
              taskId: task.id,
              fileName: 'tela.png',
              description: 'Protótipo',
              mimeType: 'image/png',
              sizeBytes: 10,
              createdAt: '2026-12-07T12:00:00.000Z',
              uploadedBy: null,
            },
          })

        return jsonResponse(404, {})
      })
    const { onSave, onClose } = renderDrawer()
    const user = userEvent.setup()

    await screen.findByText('Nenhum arquivo anexado ainda.')
    await user.upload(
      screen.getByTestId('attachments-input'),
      new File(['png'], 'tela.png', { type: 'image/png' }),
    )
    const dialog = screen.getByRole('dialog', { name: 'Anexar arquivo' })
    await user.type(within(dialog).getByLabelText('Descrição'), 'Protótipo')
    await user.click(within(dialog).getByRole('button', { name: 'Anexar' }))

    expect(
      await screen.findByRole('button', { name: 'Abrir tela.png' }),
    ).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    expect(
      fetch.mock.calls.filter(([, options]) => options?.method === 'PATCH'),
    ).toHaveLength(0)
  })

  it('não envia nada ao salvar sem mudanças', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(200, { attachments: [] }),
    )
    const { onSave } = renderDrawer()

    const form = screen.getByRole('button', { name: 'Salvar' }).closest('form')!
    form.requestSubmit()

    expect(onSave).not.toHaveBeenCalled()
  })
})
