import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { changeMyPassword } from '../../api/users'
import { PasswordStrength } from '../../components/PasswordStrength'
import { validateNewPassword } from '../register/registerValidation'

interface Errors {
  current?: string
  next?: string
  confirm?: string
}

interface ChangePasswordDialogProps {
  open: boolean
  onClose: () => void
  onChanged: () => void
}

export function ChangePasswordDialog({
  open,
  onClose,
  onChanged,
}: ChangePasswordDialogProps) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function reset() {
    setCurrent('')
    setNext('')
    setConfirm('')
    setErrors({})
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Errors = {}
    const nextError = validateNewPassword(next)

    if (!current) found.current = 'Informe a senha atual.'

    if (nextError) found.next = nextError
    else if (next === current)
      found.next = 'A nova senha deve ser diferente da atual.'

    if (!confirm) found.confirm = 'Repita a nova senha.'
    else if (confirm !== next) found.confirm = 'As senhas não são iguais.'

    setErrors(found)
    setFormError(null)

    if (Object.values(found).some(Boolean)) return

    setSaving(true)

    try {
      await changeMyPassword({ currentPassword: current, newPassword: next })
      onChanged()
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        caught.code === 'INVALID_CURRENT_PASSWORD'
      ) {
        setErrors({ current: 'A senha atual está incorreta.' })
      } else {
        setFormError(
          caught instanceof ApiError
            ? caught.message
            : 'Ocorreu um erro inesperado.',
        )
      }
    } finally {
      setSaving(false)
    }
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
        transition: { onExited: reset },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>Trocar senha</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
        <TextField
          id="current-password"
          label="Senha atual"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={current}
          disabled={saving}
          onChange={(event) => {
            setCurrent(event.target.value)
            setErrors((value) => ({ ...value, current: undefined }))
          }}
          error={Boolean(errors.current)}
          helperText={errors.current}
        />
        <Box>
          <TextField
            id="new-password"
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            fullWidth
            value={next}
            disabled={saving}
            onChange={(event) => {
              setNext(event.target.value)
              setErrors((value) => ({ ...value, next: undefined }))
            }}
            error={Boolean(errors.next)}
            helperText={errors.next ?? 'Use 8 caracteres ou mais.'}
          />
          <PasswordStrength password={next} />
        </Box>
        <TextField
          id="confirm-password"
          label="Repita a nova senha"
          type="password"
          autoComplete="new-password"
          value={confirm}
          disabled={saving}
          onChange={(event) => {
            setConfirm(event.target.value)
            setErrors((value) => ({ ...value, confirm: undefined }))
          }}
          error={Boolean(errors.confirm)}
          helperText={errors.confirm}
        />
        {formError && <Alert severity="error">{formError}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={saving}>
          {saving ? 'Salvando…' : 'Trocar senha'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
