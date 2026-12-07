import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import type { User } from '../../api/auth'
import { UserAvatar } from '../../components/UserAvatar'

interface AvatarDialogProps {
  open: boolean
  user: User
  saving: boolean
  error: string | null
  onClose: () => void
  // null remove a foto.
  onSave: (avatarUrl: string | null) => void
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)

    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

// A API guarda a foto como endereço de uma imagem na internet (http ou https).
export function AvatarDialog({
  open,
  user,
  saving,
  error,
  onClose,
  onSave,
}: AvatarDialogProps) {
  const [url, setUrl] = useState(user.avatarUrl ?? '')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const trimmed = url.trim()
  const preview = isHttpUrl(trimmed) ? trimmed : null

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!trimmed) {
      setFieldError('Cole o endereço da imagem.')
      return
    }

    if (!isHttpUrl(trimmed) || trimmed.length > 2048) {
      setFieldError('Use um endereço que comece com http:// ou https://.')
      return
    }

    onSave(trimmed)
  }

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: {
          component: 'form',
          onSubmit: handleSubmit,
          noValidate: true,
        } as object,
        transition: {
          onEnter: () => {
            setUrl(user.avatarUrl ?? '')
            setFieldError(null)
          },
        },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>Trocar foto</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 1.5 }}>
          <UserAvatar
            person={{ ...user, avatarUrl: preview }}
            size={80}
            tooltip={false}
          />
        </Box>
        <Typography sx={{ color: 'text.secondary', fontSize: 14, mb: 2 }}>
          Cole o endereço de uma imagem que já está na internet.
        </Typography>
        <TextField
          id="avatar-url"
          label="Endereço da imagem"
          type="url"
          fullWidth
          autoFocus
          placeholder="https://"
          value={url}
          disabled={saving}
          onChange={(event) => {
            setUrl(event.target.value)
            setFieldError(null)
          }}
          error={Boolean(fieldError)}
          helperText={fieldError}
        />
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {user.avatarUrl && (
          <Button
            color="error"
            disabled={saving}
            onClick={() => onSave(null)}
            sx={{ mr: 'auto' }}
          >
            Remover foto
          </Button>
        )}
        <Button onClick={onClose} color="inherit" disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={saving}>
          {saving ? 'Salvando…' : 'Salvar foto'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
