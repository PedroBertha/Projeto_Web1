import PhotoCameraOutlined from '@mui/icons-material/PhotoCameraOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import {
  type DragEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { PersonSummary } from '../api/projects'
import { PREVIEWABLE_IMAGE_TYPES, formatBytes } from '../lib/files'
import { UserAvatar } from './UserAvatar'

export interface AvatarUploadProps {
  person: PersonSummary
  // Envia a imagem escolhida; se rejeitar, a mensagem do erro aparece.
  onUpload: (file: File) => Promise<void>
  // Sem onRemove, o botão de remover não aparece.
  onRemove?: () => Promise<void>
  size?: number
  maxBytes?: number
  disabled?: boolean
  // Conteúdo acima dos botões (por exemplo, nome e usuário).
  label?: ReactNode
}

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024

const errorText = (caught: unknown) =>
  caught instanceof Error && caught.message
    ? caught.message
    : 'Não foi possível salvar a foto.'

// Foto de perfil com botão de câmera: escolha ou arraste uma imagem para
// trocar. Mostra a prévia enquanto envia e confere tipo e tamanho antes.
export function AvatarUpload({
  person,
  onUpload,
  onRemove,
  size = 88,
  maxBytes = DEFAULT_MAX_BYTES,
  disabled = false,
  label,
}: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Libera a prévia local quando ela deixa de ser usada.
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  async function choose(file: File | undefined) {
    if (!file || busy) return

    if (!PREVIEWABLE_IMAGE_TYPES.includes(file.type)) {
      setError('Escolha uma imagem JPG, PNG, WebP ou GIF.')
      return
    }

    if (file.size > maxBytes) {
      setError(`A imagem passa do limite de ${formatBytes(maxBytes)}.`)
      return
    }

    setError(null)
    setBusy(true)
    setPreview(URL.createObjectURL(file))

    try {
      await onUpload(file)
    } catch (caught) {
      setError(errorText(caught))
    } finally {
      setBusy(false)
      setPreview(null)
    }
  }

  async function remove() {
    if (!onRemove) return

    setError(null)
    setBusy(true)

    try {
      await onRemove()
    } catch (caught) {
      setError(errorText(caught))
    } finally {
      setBusy(false)
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)

    if (!disabled) void choose(event.dataTransfer.files[0])
  }

  const locked = disabled || busy
  const shown = preview ? { ...person, avatarUrl: preview } : person

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <ButtonBase
        aria-label="Trocar foto"
        disabled={locked}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        sx={{
          position: 'relative',
          borderRadius: '50%',
          flexShrink: 0,
          outline: dragging ? '3px solid' : 'none',
          outlineColor: 'primary.main',
          outlineOffset: 3,
          '&:hover .avatar-overlay, &.Mui-focusVisible .avatar-overlay': {
            opacity: 1,
          },
        }}
      >
        <UserAvatar person={shown} size={size} tooltip={false} />
        <Box
          className="avatar-overlay"
          sx={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'rgba(11, 16, 32, 0.55)',
            color: '#fff',
            opacity: busy || dragging ? 1 : 0,
            transition: 'opacity 120ms',
          }}
        >
          {busy ? (
            <CircularProgress size={size * 0.32} sx={{ color: '#fff' }} />
          ) : (
            <PhotoCameraOutlined sx={{ fontSize: size * 0.3 }} />
          )}
        </Box>
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            right: -2,
            bottom: -2,
            width: size * 0.34,
            height: size * 0.34,
            minWidth: 26,
            minHeight: 26,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            border: '2px solid',
            borderColor: 'background.paper',
          }}
        >
          <PhotoCameraOutlined sx={{ fontSize: 15 }} />
        </Box>
      </ButtonBase>
      <input
        ref={inputRef}
        type="file"
        accept={PREVIEWABLE_IMAGE_TYPES.join(',')}
        hidden
        data-testid="avatar-input"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          void choose(file)
        }}
      />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        {label}
        <Box
          sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: label ? 1 : 0 }}
        >
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            sx={{ borderColor: 'divider' }}
            disabled={locked}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? 'Salvando…' : 'Enviar foto'}
          </Button>
          {onRemove && person.avatarUrl && (
            <Button
              size="small"
              color="error"
              disabled={locked}
              onClick={() => void remove()}
            >
              Remover
            </Button>
          )}
        </Box>
        <Typography
          role={error ? 'alert' : undefined}
          sx={{
            mt: 0.75,
            fontSize: 12.5,
            color: error ? 'error.main' : 'text.secondary',
          }}
        >
          {error ?? `JPG, PNG, WebP ou GIF, até ${formatBytes(maxBytes)}.`}
        </Typography>
      </Box>
    </Box>
  )
}
