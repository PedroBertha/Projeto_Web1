import CloseRounded from '@mui/icons-material/CloseRounded'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { type FormEvent, useState } from 'react'
import type {
  BoardColumn,
  ProjectMember,
  Task,
  TaskFields,
  TaskPriority,
} from '../../api/projects'
import { UserAvatar } from '../../components/UserAvatar'
import { PRIORITIES, PRIORITY_LABEL, timeAgo } from '../../lib/format'
import { priorityColors } from '../../theme/tokens'
import { TaskAttachments } from './TaskAttachments'

interface TaskDrawerProps {
  projectId: string
  task: Task | null
  columns: BoardColumn[]
  members: ProjectMember[]
  myUserId: number
  canEditAny: boolean
  canAssign: boolean
  canMove: boolean
  canDelete: boolean
  canUploadAttachments: boolean
  isAdmin: boolean
  onClose: () => void
  onSave: (taskId: string, fields: Partial<TaskFields>) => Promise<boolean>
  onMove: (taskId: string, columnId: string) => Promise<void>
  onDelete: (taskId: string) => Promise<void>
}

function fieldsOf(task: Task): TaskFields {
  return {
    title: task.title,
    description: task.description,
    priority: task.priority,
    startDate: task.startDate,
    dueDate: task.dueDate,
    assigneeId: task.assignee?.id ?? null,
  }
}

function TaskForm(props: TaskDrawerProps & { task: Task }) {
  const { task, members, myUserId } = props
  const [form, setForm] = useState<TaskFields>(() => fieldsOf(task))
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const own = task.createdById === myUserId || task.assignee?.id === myUserId
  const canEdit = props.canEditAny || own
  const original = fieldsOf(task)
  const changed = (Object.keys(form) as (keyof TaskFields)[]).filter(
    (key) => form[key] !== original[key],
  )

  const set = <K extends keyof TaskFields>(key: K, value: TaskFields[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    // Formulários das janelas abertas daqui (como a de anexar arquivo) ficam
    // em portais, mas o evento de envio sobe até aqui pela árvore do React.
    if (event.target !== event.currentTarget || !changed.length) return

    if (!form.title.trim()) {
      setError('A tarefa precisa de um título.')
      return
    }

    if (form.startDate && form.dueDate && form.dueDate < form.startDate) {
      setError('O prazo não pode ser anterior à data de início.')
      return
    }

    setError(null)
    setSaving(true)
    const fields = Object.fromEntries(
      changed.map((key) => [
        key,
        key === 'title' ? form.title.trim() : form[key],
      ]),
    )
    const ok = await props.onSave(task.id, fields)
    setSaving(false)

    if (ok) props.onClose()
  }

  // Sem ASSIGN_TASKS, a pessoa só pode se colocar (ou tirar) como responsável.
  const assignable = props.canAssign
    ? members
    : members.filter((m) => m.id === myUserId || m.id === original.assigneeId)

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 3,
          pt: 2,
          pb: 1,
        }}
      >
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mr: 'auto' }}>
          Criada {timeAgo(task.createdAt)}
        </Typography>
        <IconButton aria-label="Fechar" onClick={props.onClose} edge="end">
          <CloseRounded />
        </IconButton>
      </Box>

      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: 3,
          pt: 1,
          pb: 3,
          display: 'flex',
          flexDirection: 'column',
          gap: 2.5,
        }}
      >
        <TextField
          label="Título"
          value={form.title}
          onChange={(event) => set('title', event.target.value)}
          disabled={!canEdit}
          multiline
          slotProps={{ htmlInput: { maxLength: 200 } }}
          sx={{
            '& textarea': { fontSize: 18, fontWeight: 600, lineHeight: 1.35 },
          }}
        />

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField
            select
            label="Coluna"
            value={task.columnId}
            disabled={!props.canMove}
            onChange={(event) => void props.onMove(task.id, event.target.value)}
          >
            {props.columns.map((column) => (
              <MenuItem key={column.id} value={column.id}>
                {column.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Prioridade"
            value={form.priority}
            disabled={!canEdit}
            onChange={(event) =>
              set('priority', event.target.value as TaskPriority)
            }
          >
            {PRIORITIES.map((priority) => (
              <MenuItem key={priority} value={priority}>
                <Box
                  component="span"
                  sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}
                >
                  <Box
                    component="span"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: priorityColors[priority],
                    }}
                  />
                  {PRIORITY_LABEL[priority]}
                </Box>
              </MenuItem>
            ))}
          </TextField>
        </Box>

        <TextField
          select
          label="Responsável"
          value={form.assigneeId ?? ''}
          disabled={!canEdit}
          onChange={(event) =>
            set(
              'assigneeId',
              event.target.value === '' ? null : Number(event.target.value),
            )
          }
        >
          <MenuItem value="">
            <Typography component="span" sx={{ color: 'text.secondary' }}>
              Ninguém
            </Typography>
          </MenuItem>
          {assignable.map((member) => (
            <MenuItem key={member.id} value={member.id}>
              <Box
                component="span"
                sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25 }}
              >
                <UserAvatar person={member} size={22} tooltip={false} />
                {member.name}
                {member.id === myUserId && (
                  <Typography
                    component="span"
                    sx={{ fontSize: 13, color: 'text.secondary' }}
                  >
                    (você)
                  </Typography>
                )}
              </Box>
            </MenuItem>
          ))}
        </TextField>

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField
            type="date"
            label="Início"
            value={form.startDate ?? ''}
            disabled={!canEdit}
            onChange={(event) => set('startDate', event.target.value || null)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            type="date"
            label="Prazo"
            value={form.dueDate ?? ''}
            disabled={!canEdit}
            onChange={(event) => set('dueDate', event.target.value || null)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Box>

        <TextField
          label="Descrição"
          placeholder="Detalhes, links, critérios de pronto…"
          value={form.description}
          disabled={!canEdit}
          onChange={(event) => set('description', event.target.value)}
          multiline
          minRows={5}
          slotProps={{ htmlInput: { maxLength: 5000 } }}
        />

        <TaskAttachments
          projectId={props.projectId}
          taskId={task.id}
          myUserId={myUserId}
          canUpload={props.canUploadAttachments}
          isAdmin={props.isAdmin}
        />

        {!canEdit && (
          <Alert severity="info">
            Você só pode editar as tarefas que criou ou de que é responsável.
          </Alert>
        )}
        {error && <Alert severity="error">{error}</Alert>}
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 3,
          py: 2,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        {props.canDelete &&
          (confirmDelete ? (
            <>
              <Typography sx={{ fontSize: 14, mr: 0.5 }}>
                Excluir mesmo?
              </Typography>
              <Button
                color="error"
                variant="contained"
                size="small"
                onClick={() => void props.onDelete(task.id)}
              >
                Excluir
              </Button>
              <Button
                color="inherit"
                size="small"
                onClick={() => setConfirmDelete(false)}
              >
                Não
              </Button>
            </>
          ) : (
            <Button
              color="error"
              startIcon={<DeleteOutlineRounded />}
              onClick={() => setConfirmDelete(true)}
            >
              Excluir
            </Button>
          ))}
        <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
          <Button color="inherit" onClick={props.onClose}>
            {changed.length ? 'Descartar' : 'Fechar'}
          </Button>
          {canEdit && (
            <Button
              type="submit"
              variant="contained"
              disabled={!changed.length || saving}
            >
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  )
}

// Painel lateral com os detalhes da tarefa aberta. O quadro continua visível
// atrás, então dá para fechar e voltar ao mesmo ponto.
export function TaskDrawer(props: TaskDrawerProps) {
  return (
    <Drawer
      anchor="right"
      open={props.task !== null}
      onClose={props.onClose}
      slotProps={{
        paper: { sx: { width: { xs: '100%', sm: 460 }, border: 0 } },
      }}
    >
      {props.task && (
        <TaskForm key={props.task.id} {...props} task={props.task} />
      )}
    </Drawer>
  )
}
