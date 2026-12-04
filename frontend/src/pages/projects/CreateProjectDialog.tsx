import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type FormEvent, useState } from 'react'
import { ApiError } from '../../api/client'
import { createProject, type ProjectDetail } from '../../api/projects'

interface CreateProjectDialogProps {
  open: boolean
  onClose: () => void
  onCreated: (project: ProjectDetail) => void
}

export function CreateProjectDialog({
  open,
  onClose,
  onCreated,
}: CreateProjectDialogProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function reset() {
    setName('')
    setDescription('')
    setNameError(null)
    setError(null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!name.trim()) {
      setNameError('Dê um nome ao projeto.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const { project } = await createProject({
        name: name.trim(),
        description: description.trim(),
      })
      reset()
      onCreated(project)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Ocorreu um erro inesperado.',
      )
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
      <DialogTitle sx={{ pb: 0.5 }}>Novo projeto</DialogTitle>
      <DialogContent>
        <Typography sx={{ color: 'text.secondary', fontSize: 14, mb: 2.5 }}>
          O quadro começa com as colunas A fazer, Em andamento e Concluído. Você
          pode mudá-las depois.
        </Typography>
        <TextField
          label="Nome"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setNameError(null)
          }}
          error={nameError !== null}
          helperText={nameError}
          autoFocus
          slotProps={{ htmlInput: { maxLength: 100 } }}
          sx={{ mb: 2 }}
        />
        <TextField
          label="Descrição (opcional)"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          multiline
          minRows={3}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
        />
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={saving}>
          {saving ? 'Criando…' : 'Criar projeto'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
