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
import {
  createInvitation,
  createProject,
  type ProjectDetail,
} from '../../api/projects'
import { useSession } from '../../session/SessionContext'
import {
  EMAIL_PATTERN,
  EmailChipsField,
  splitEmails,
} from '../../components/EmailChipsField'

// Resultado dos convites enviados junto com a criação do projeto.
export interface InviteReport {
  sent: string[]
  failed: { email: string; message: string }[]
}

interface CreateProjectDialogProps {
  open: boolean
  onClose: () => void
  onCreated: (project: ProjectDetail, invites: InviteReport) => void
}

const errorMessage = (caught: unknown) =>
  caught instanceof ApiError ? caught.message : 'Ocorreu um erro inesperado.'

export function CreateProjectDialog({
  open,
  onClose,
  onCreated,
}: CreateProjectDialogProps) {
  const { user } = useSession()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [emails, setEmails] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function reset() {
    setName('')
    setDescription('')
    setEmails([])
    setDraft('')
    setNameError(null)
    setError(null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!name.trim()) {
      setNameError('Dê um nome ao projeto.')
      return
    }

    // O que ficou digitado no campo de e-mail também é convidado.
    const typed = splitEmails(draft).filter(
      (email) => email !== user.email.toLowerCase(),
    )
    const invalid = typed.find((email) => !EMAIL_PATTERN.test(email))

    if (invalid) {
      setError(`Corrija o e-mail “${invalid}” ou apague-o antes de criar.`)
      return
    }

    const invitees = [...new Set([...emails, ...typed])]
    setSaving(true)
    setError(null)

    let project: ProjectDetail

    try {
      project = (
        await createProject({
          name: name.trim(),
          description: description.trim(),
        })
      ).project
    } catch (caught) {
      setError(errorMessage(caught))
      setSaving(false)
      return
    }

    const results = await Promise.allSettled(
      invitees.map((email) => createInvitation(project.id, email)),
    )
    const report: InviteReport = { sent: [], failed: [] }

    results.forEach((result, index) => {
      const email = invitees[index]!

      if (result.status === 'fulfilled') report.sent.push(email)
      else report.failed.push({ email, message: errorMessage(result.reason) })
    })

    setSaving(false)
    onCreated(project, report)
  }

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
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
          disabled={saving}
          slotProps={{ htmlInput: { maxLength: 100 } }}
          sx={{ mb: 2 }}
        />
        <TextField
          label="Descrição (opcional)"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          multiline
          minRows={3}
          disabled={saving}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
          sx={{ mb: 2 }}
        />
        <EmailChipsField
          emails={emails}
          onChange={setEmails}
          ownEmail={user.email}
          draft={draft}
          onDraftChange={setDraft}
          disabled={saving}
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
          {saving
            ? 'Criando…'
            : emails.length > 0
              ? 'Criar e convidar'
              : 'Criar projeto'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
