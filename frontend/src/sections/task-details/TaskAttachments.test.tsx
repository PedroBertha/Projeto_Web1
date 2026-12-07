import { ThemeProvider } from '@mui/material/styles'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '../../test/render'
import { theme } from '../../theme/theme'
import { TaskAttachments } from './TaskAttachments'

const projectId = '550e8400-e29b-41d4-a716-446655440000'
const taskId = '0192f1a0-7c3e-7d4b-9a1e-3f2b1c0d9e91'
const base = `/api/projects/${projectId}/tasks/${taskId}/attachments`

const attachment = (
  id: string,
  fileName: string,
  uploaderId: number,
  description: string | null = null,
) => ({
  id,
  taskId,
  fileName,
  description,
  mimeType: 'application/pdf',
  sizeBytes: 2048,
  createdAt: new Date().toISOString(),
  uploadedBy: { id: uploaderId, name: `Pessoa ${uploaderId}`, avatarUrl: null },
})

type Handler = (init?: RequestInit) => Response

function mockApi(responses: Record<string, Handler>) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input, init) => {
      const make = responses[`${init?.method ?? 'GET'} ${String(input)}`]

      return make ? make(init) : jsonResponse(404, {})
    })
}

function renderAttachments(props: { canUpload?: boolean; isAdmin?: boolean }) {
  return render(
    <ThemeProvider theme={theme}>
      <TaskAttachments
        projectId={projectId}
        taskId={taskId}
        myUserId={1}
        canUpload={props.canUpload ?? true}
        isAdmin={props.isAdmin ?? false}
      />
    </ThemeProvider>,
  )
}

describe('TaskAttachments', () => {
  it('carrega os anexos e abre com a descrição', async () => {
    mockApi({
      [`GET ${base}`]: () =>
        jsonResponse(200, {
          attachments: [attachment('a1', 'Briefing.pdf', 2, 'Escopo inicial')],
        }),
    })
    renderAttachments({})
    const user = userEvent.setup()

    await user.click(
      await screen.findByRole('button', { name: 'Abrir Briefing.pdf' }),
    )
    const viewer = screen.getByRole('dialog', { name: 'Briefing.pdf' })
    expect(
      within(viewer).getByRole('link', { name: 'Baixar' }),
    ).toHaveAttribute('href', `${base}/a1/download`)
    expect(within(viewer).getByText('Escopo inicial')).toBeInTheDocument()
    // Enviado por outra pessoa e sem ser ADMIN: não pode excluir.
    expect(within(viewer).queryByRole('button', { name: 'Excluir' })).toBeNull()
  })

  it('envia o arquivo com a descrição em multipart', async () => {
    const fetch = mockApi({
      [`GET ${base}`]: () => jsonResponse(200, { attachments: [] }),
      [`POST ${base}`]: () =>
        jsonResponse(201, {
          attachment: attachment('a2', 'notas.docx', 1, 'Ata da reunião'),
        }),
    })
    renderAttachments({})
    const user = userEvent.setup()

    await screen.findByText('Nenhum arquivo anexado ainda.')
    const file = new File(['x'], 'notas.docx')
    await user.upload(screen.getByTestId('attachments-input'), file)
    await user.type(screen.getByLabelText('Descrição'), 'Ata da reunião')
    await user.click(screen.getByRole('button', { name: 'Anexar' }))

    expect(
      await screen.findByRole('button', { name: 'Abrir notas.docx' }),
    ).toHaveTextContent('Ata da reunião')
    const call = fetch.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    )
    const body = call?.[1]?.body as FormData
    expect(body.get('file')).toBe(file)
    expect(body.get('description')).toBe('Ata da reunião')
    expect(call?.[1]?.headers).toBeUndefined()
  })

  it('edita a descrição do próprio anexo', async () => {
    const fetch = mockApi({
      [`GET ${base}`]: () =>
        jsonResponse(200, { attachments: [attachment('a3', 'meu.pdf', 1)] }),
      [`PATCH ${base}/a3`]: () =>
        jsonResponse(200, {
          attachment: attachment('a3', 'meu.pdf', 1, 'Contrato assinado'),
        }),
    })
    renderAttachments({})
    const user = userEvent.setup()

    await user.click(
      await screen.findByRole('button', { name: 'Abrir meu.pdf' }),
    )
    await user.click(screen.getByRole('button', { name: 'Editar descrição' }))
    await user.type(
      screen.getByLabelText('Descrição do anexo'),
      'Contrato assinado',
    )
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(
      await screen.findByTestId('attachment-viewer-description'),
    ).toHaveTextContent('Contrato assinado')
    expect(fetch).toHaveBeenCalledWith(
      `${base}/a3`,
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ description: 'Contrato assinado' }),
      }),
    )
  })

  it('exclui o próprio anexo', async () => {
    mockApi({
      [`GET ${base}`]: () =>
        jsonResponse(200, { attachments: [attachment('a4', 'meu.pdf', 1)] }),
      [`DELETE ${base}/a4`]: () => new Response(null, { status: 204 }),
    })
    renderAttachments({})
    const user = userEvent.setup()

    await user.click(
      await screen.findByRole('button', { name: 'Abrir meu.pdf' }),
    )
    await user.click(screen.getByRole('button', { name: 'Excluir' }))
    await user.click(screen.getByRole('button', { name: 'Excluir' }))

    expect(
      await screen.findByText('Nenhum arquivo anexado ainda.'),
    ).toBeVisible()
  })

  it('mostra o erro da API ao enviar', async () => {
    mockApi({
      [`GET ${base}`]: () => jsonResponse(200, { attachments: [] }),
      [`POST ${base}`]: () =>
        jsonResponse(413, {
          error: {
            code: 'FILE_TOO_LARGE',
            message: 'O arquivo passa do limite de 4 MB.',
          },
        }),
    })
    renderAttachments({})
    const user = userEvent.setup()

    await screen.findByText('Nenhum arquivo anexado ainda.')
    await user.upload(
      screen.getByTestId('attachments-input'),
      new File(['x'], 'video.mp4'),
    )
    await user.click(screen.getByRole('button', { name: 'Anexar' }))

    expect(
      await screen.findByText(/O arquivo passa do limite de 4 MB/),
    ).toBeInTheDocument()
  })
})
