import { ThemeProvider } from '@mui/material/styles'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { theme } from '../theme/theme'
import { AvatarUpload, type AvatarUploadProps } from './AvatarUpload'

const person = { id: 1, name: 'Pedro Bertha', avatarUrl: null }

const image = (name = 'eu.png', type = 'image/png', size = 1000) =>
  new File([new Uint8Array(size)], name, { type })

beforeEach(() => {
  // jsdom não cria URLs de prévia.
  URL.createObjectURL = vi.fn(() => 'blob:previa')
  URL.revokeObjectURL = vi.fn()
})

function renderUpload(props: Partial<AvatarUploadProps> = {}) {
  const onUpload = vi.fn(async (_file: File) => {})
  render(
    <ThemeProvider theme={theme}>
      <AvatarUpload person={person} onUpload={onUpload} {...props} />
    </ThemeProvider>,
  )

  return { onUpload: (props.onUpload as typeof onUpload) ?? onUpload }
}

describe('AvatarUpload', () => {
  it('envia a imagem escolhida', async () => {
    const { onUpload } = renderUpload()
    const file = image()

    await userEvent.upload(screen.getByTestId('avatar-input'), file)

    expect(onUpload).toHaveBeenCalledWith(file)
  })

  it('recusa arquivo que não é imagem sem enviar', async () => {
    const { onUpload } = renderUpload()
    const user = userEvent.setup({ applyAccept: false })

    await user.upload(
      screen.getByTestId('avatar-input'),
      image('notas.pdf', 'application/pdf'),
    )

    expect(onUpload).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Escolha uma imagem JPG, PNG, WebP ou GIF.',
    )
  })

  it('recusa imagem acima do limite', async () => {
    const { onUpload } = renderUpload({ maxBytes: 500 })

    await userEvent.upload(screen.getByTestId('avatar-input'), image())

    expect(onUpload).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('limite de 500 B')
  })

  it('mostra o erro devolvido pelo envio', async () => {
    renderUpload({
      onUpload: vi.fn(async () => {
        throw new Error('A imagem passa do limite de 2 MB.')
      }),
    })

    await userEvent.upload(screen.getByTestId('avatar-input'), image())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A imagem passa do limite de 2 MB.',
    )
  })

  it('só oferece remover quando há foto', async () => {
    const onRemove = vi.fn(async () => {})
    const { rerender } = render(
      <ThemeProvider theme={theme}>
        <AvatarUpload person={person} onUpload={vi.fn()} onRemove={onRemove} />
      </ThemeProvider>,
    )

    expect(screen.queryByRole('button', { name: 'Remover' })).toBeNull()

    rerender(
      <ThemeProvider theme={theme}>
        <AvatarUpload
          person={{ ...person, avatarUrl: '/api/users/avatars/x' }}
          onUpload={vi.fn()}
          onRemove={onRemove}
        />
      </ThemeProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Remover' }))

    expect(onRemove).toHaveBeenCalled()
  })
})
