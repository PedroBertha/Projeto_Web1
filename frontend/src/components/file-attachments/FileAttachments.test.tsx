import { ThemeProvider } from '@mui/material/styles'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { theme } from '../../theme/theme'
import {
  type AttachmentItem,
  FileAttachments,
  type FileAttachmentsProps,
} from './FileAttachments'

const items: AttachmentItem[] = [
  {
    id: 'a1',
    fileName: 'Relatório.pdf',
    description: 'Relatório aprovado pelo cliente',
    mimeType: 'application/pdf',
    sizeBytes: 1536,
    href: '/download/a1',
    uploadedBy: { name: 'Ana' },
  },
  {
    id: 'a2',
    fileName: 'tela.png',
    description: null,
    mimeType: 'image/png',
    sizeBytes: 3 * 1024 * 1024,
    href: '/download/a2',
  },
  {
    id: 'a3',
    fileName: 'dados.zip',
    description: 'Base de dados de teste',
    mimeType: 'application/zip',
    sizeBytes: 900,
    href: '/download/a3',
  },
]

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:previa')
  URL.revokeObjectURL = vi.fn()
})

function renderAttachments(props: Partial<FileAttachmentsProps> = {}) {
  const onUpload = vi.fn(async (_file: File, _description: string) => {})
  render(
    <ThemeProvider theme={theme}>
      <FileAttachments items={items} onUpload={onUpload} {...props} />
    </ThemeProvider>,
  )

  return { onUpload }
}

const tile = (fileName: string) =>
  screen.getByRole('button', { name: `Abrir ${fileName}` })

describe('FileAttachments', () => {
  it('mostra cada anexo só com a imagem e a descrição', () => {
    renderAttachments()

    const pdf = tile('Relatório.pdf')
    expect(pdf).toHaveTextContent('Relatório aprovado pelo cliente')
    expect(pdf).not.toHaveTextContent('1,5 KB')
    expect(pdf).not.toHaveTextContent('Ana')
    // Imagem aparece como miniatura.
    expect(tile('tela.png').querySelector('img')).toHaveAttribute(
      'src',
      '/download/a2',
    )
    // Sem descrição, o nome do arquivo ocupa o lugar.
    expect(tile('tela.png')).toHaveTextContent('tela.png')
  })

  it('pede a descrição antes de anexar e envia junto', async () => {
    const { onUpload } = renderAttachments()
    const user = userEvent.setup()
    const file = new File(['a'], 'planilha.xlsx')

    await user.upload(screen.getByTestId('attachments-input'), file)
    const dialog = screen.getByRole('dialog', { name: 'Anexar arquivo' })
    await user.type(
      within(dialog).getByLabelText('Descrição'),
      '  Orçamento revisado ',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Anexar' }))

    expect(onUpload).toHaveBeenCalledWith(file, 'Orçamento revisado')
  })

  it('aceita vários arquivos, cada um com sua descrição', async () => {
    const { onUpload } = renderAttachments()
    const user = userEvent.setup()
    const files = [
      new File(['a'], 'a.txt', { type: 'text/plain' }),
      new File(['b'], 'b.mp3', { type: 'audio/mpeg' }),
    ]

    await user.upload(screen.getByTestId('attachments-input'), files)
    const dialog = screen.getByRole('dialog', { name: 'Anexar 2 arquivos' })
    const fields = within(dialog).getAllByLabelText('Descrição')
    await user.type(fields[1]!, 'Gravação da reunião')
    await user.click(within(dialog).getByRole('button', { name: 'Anexar' }))

    expect(onUpload).toHaveBeenNthCalledWith(1, files[0], '')
    expect(onUpload).toHaveBeenNthCalledWith(2, files[1], 'Gravação da reunião')
  })

  it('cancelar não envia nada', async () => {
    const { onUpload } = renderAttachments()
    const user = userEvent.setup()

    await user.upload(
      screen.getByTestId('attachments-input'),
      new File(['a'], 'a.txt'),
    )
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onUpload).not.toHaveBeenCalled()
  })

  it('não envia arquivo acima do limite', async () => {
    const { onUpload } = renderAttachments({ maxBytes: 10 })
    const user = userEvent.setup()

    await user.upload(
      screen.getByTestId('attachments-input'),
      new File(['conteúdo grande'], 'grande.txt'),
    )

    expect(screen.getByText(/passa do limite/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anexar' })).toBeDisabled()
    expect(onUpload).not.toHaveBeenCalled()
  })

  it('mostra o erro do envio junto do nome do arquivo', async () => {
    renderAttachments({
      onUpload: vi.fn(async () => {
        throw new Error('Você não tem permissão para enviar anexos.')
      }),
    })
    const user = userEvent.setup()

    await user.upload(
      screen.getByTestId('attachments-input'),
      new File(['x'], 'nota.txt'),
    )
    await user.click(screen.getByRole('button', { name: 'Anexar' }))

    expect(
      await screen.findByText(/Você não tem permissão para enviar anexos/),
    ).toBeInTheDocument()
    expect(screen.getByText('nota.txt')).toBeInTheDocument()
  })

  it('ao clicar, abre o arquivo com a descrição', async () => {
    renderAttachments()
    const user = userEvent.setup()

    await user.click(tile('Relatório.pdf'))
    const viewer = screen.getByRole('dialog', { name: 'Relatório.pdf' })

    expect(viewer.querySelector('iframe')).toHaveAttribute(
      'src',
      '/download/a1',
    )
    expect(
      within(viewer).getByTestId('attachment-viewer-description'),
    ).toHaveTextContent('Relatório aprovado pelo cliente')
    expect(within(viewer).getByText(/enviado por Ana/)).toBeInTheDocument()
    expect(
      within(viewer).getByRole('link', { name: 'Baixar' }),
    ).toHaveAttribute('href', '/download/a1')
  })

  it('arquivo sem prévia mostra o aviso para baixar', async () => {
    renderAttachments()
    await userEvent.click(tile('dados.zip'))

    expect(
      screen.getByText(/Este tipo de arquivo não abre aqui/),
    ).toBeInTheDocument()
    expect(
      screen.getByTestId('attachment-viewer-description'),
    ).toHaveTextContent('Base de dados de teste')
  })

  it('quem pode gerenciar edita a descrição e exclui', async () => {
    const onDescriptionChange = vi.fn(async () => {})
    const onRemove = vi.fn(async () => {})
    renderAttachments({
      onDescriptionChange,
      onRemove,
      canManage: (item) => item.id === 'a1',
    })
    const user = userEvent.setup()

    await user.click(tile('tela.png'))
    expect(
      screen.queryByRole('button', { name: 'Editar descrição' }),
    ).toBeNull()
    expect(screen.queryByRole('button', { name: 'Excluir' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Fechar' }))

    await user.click(
      await screen.findByRole('button', { name: 'Abrir Relatório.pdf' }),
    )
    await user.click(screen.getByRole('button', { name: 'Editar descrição' }))
    const field = screen.getByLabelText('Descrição do anexo')
    await user.clear(field)
    await user.type(field, 'Versão final')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(onDescriptionChange).toHaveBeenCalledWith(items[0], 'Versão final')

    await user.click(screen.getByRole('button', { name: 'Excluir' }))
    await user.click(screen.getByRole('button', { name: 'Excluir' }))
    expect(onRemove).toHaveBeenCalledWith(items[0])
  })

  it('sem permissão de envio, esconde a área de envio', () => {
    renderAttachments({ items: [], canUpload: false, emptyText: 'Vazio.' })

    expect(
      screen.queryByRole('button', { name: 'Escolher arquivos' }),
    ).toBeNull()
    expect(screen.getByText('Vazio.')).toBeInTheDocument()
  })
})
