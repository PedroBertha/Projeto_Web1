import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { ApiError } from '../../api/client'
import {
  type ProjectMember,
  type ProjectPermission,
  type ProjectRole,
  removeMember,
  updateMember,
} from '../../api/projects'

export const PERMISSION_LABEL: Record<ProjectPermission, string> = {
  CREATE_TASKS: 'Criar tarefas',
  EDIT_TASKS: 'Editar qualquer tarefa',
  MOVE_TASKS: 'Mover tarefas',
  DELETE_TASKS: 'Excluir tarefas',
  ASSIGN_TASKS: 'Definir responsáveis',
  MANAGE_COLUMNS: 'Gerenciar colunas',
  UPLOAD_ATTACHMENTS: 'Enviar anexos',
}

const PERMISSIONS = Object.keys(PERMISSION_LABEL) as ProjectPermission[]

interface MemberEditorProps {
  projectId: string
  member: ProjectMember
  onDone: () => void
}

// Edição de um membro pelo administrador: papel, permissões e remoção.
export function MemberEditor({ projectId, member, onDone }: MemberEditorProps) {
  const [role, setRole] = useState<ProjectRole>(member.role)
  const [permissions, setPermissions] = useState<ProjectPermission[]>(
    member.role === 'ADMIN' ? [] : member.permissions,
  )
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const changed =
    role !== member.role ||
    (role === 'MEMBER' &&
      (permissions.length !== member.permissions.length ||
        permissions.some((p) => !member.permissions.includes(p))))

  async function run(action: 'save' | 'remove') {
    setBusy(action)
    setError(null)

    try {
      if (action === 'save') {
        await updateMember(
          projectId,
          member.id,
          role === 'ADMIN' ? { role } : { role, permissions },
        )
      } else {
        await removeMember(projectId, member.id)
      }

      onDone()
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Ocorreu um erro inesperado.',
      )
      setBusy(null)
    }
  }

  const toggle = (permission: ProjectPermission) =>
    setPermissions((prev) =>
      prev.includes(permission)
        ? prev.filter((p) => p !== permission)
        : [...prev, permission],
    )

  return (
    <Box
      sx={{
        mt: 1,
        mb: 1.5,
        p: 2,
        borderRadius: 2,
        bgcolor: 'nexo.boardColumn',
      }}
    >
      <ToggleButtonGroup
        exclusive
        size="small"
        fullWidth
        value={role}
        onChange={(_, value: ProjectRole | null) => value && setRole(value)}
        aria-label={`Papel de ${member.name}`}
        sx={{ bgcolor: 'background.paper', mb: 1.5 }}
      >
        <ToggleButton value="MEMBER" sx={{ textTransform: 'none' }}>
          Membro
        </ToggleButton>
        <ToggleButton value="ADMIN" sx={{ textTransform: 'none' }}>
          Administrador
        </ToggleButton>
      </ToggleButtonGroup>

      {role === 'ADMIN' ? (
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          Administradores podem tudo no projeto, inclusive convidar e remover
          pessoas.
        </Typography>
      ) : (
        <Box
          role="group"
          aria-label="Permissões"
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            columnGap: 1,
          }}
        >
          {PERMISSIONS.map((permission) => (
            <FormControlLabel
              key={permission}
              control={
                <Checkbox
                  size="small"
                  checked={permissions.includes(permission)}
                  onChange={() => toggle(permission)}
                />
              }
              label={PERMISSION_LABEL[permission]}
              slotProps={{ typography: { sx: { fontSize: 13 } } }}
              sx={{ mr: 0 }}
            />
          ))}
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5 }}>
        {confirmRemove ? (
          <>
            <Typography sx={{ fontSize: 13 }}>
              Remover {member.name}?
            </Typography>
            <Button
              size="small"
              color="error"
              variant="contained"
              disabled={busy !== null}
              onClick={() => void run('remove')}
            >
              Remover
            </Button>
            <Button
              size="small"
              color="inherit"
              onClick={() => setConfirmRemove(false)}
            >
              Não
            </Button>
          </>
        ) : (
          <Button
            size="small"
            color="error"
            onClick={() => setConfirmRemove(true)}
          >
            Remover do projeto
          </Button>
        )}
        <Button
          size="small"
          variant="contained"
          sx={{ ml: 'auto' }}
          disabled={!changed || busy !== null}
          onClick={() => void run('save')}
        >
          {busy === 'save' ? 'Salvando…' : 'Salvar'}
        </Button>
      </Box>
    </Box>
  )
}
