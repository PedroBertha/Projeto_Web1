import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { ApiError } from '../../api/client'
import { deleteProject } from '../../api/projects'

// Confirmação para excluir o projeto inteiro. Para evitar clique por engano,
// o botão só libera depois de digitar o nome do projeto.
export function DeleteProjectDialog({
  open,
  project,
  onClose,
  onDeleted,
}: {
  open: boolean
  project: { id: string; name: string }
  onClose: () => void
  onDeleted: () => void
}) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const matches = typed.trim() === project.name.trim()

  const close = () => {
    if (busy) return
    setTyped('')
    setError(null)
    onClose()
  }

  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await deleteProject(project.id)
      setTyped('')
      onDeleted()
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível excluir o projeto.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs">
      <DialogTitle>Excluir “{project.name}”?</DialogTitle>
      <DialogContent>
        <Typography sx={{ color: 'text.secondary', mb: 2.5 }}>
          Todas as colunas, tarefas, anexos, membros e convites deste projeto
          serão apagados. Isso não pode ser desfeito.
        </Typography>
        <TextField
          autoFocus
          fullWidth
          label="Digite o nome do projeto para confirmar"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && matches && !busy) void confirm()
          }}
        />
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={close} disabled={busy}>
          Cancelar
        </Button>
        <Button
          color="error"
          variant="contained"
          disabled={!matches || busy}
          onClick={() => void confirm()}
        >
          {busy ? 'Excluindo…' : 'Excluir projeto'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
