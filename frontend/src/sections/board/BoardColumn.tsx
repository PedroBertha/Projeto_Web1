import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import AddRounded from '@mui/icons-material/AddRounded'
import CheckRounded from '@mui/icons-material/CheckRounded'
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import InputBase from '@mui/material/InputBase'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListSubheader from '@mui/material/ListSubheader'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { type KeyboardEvent, useState } from 'react'
import type {
  BoardColumn as Column,
  ColumnStatus,
  Task,
} from '../../api/projects'
import { STATUS_DOT, STATUS_LABEL } from '../../theme/statusColors'
import { TaskCard } from './TaskCard'

export const COLUMN_WIDTH = 296

// Id da coluna no arrastar e soltar das colunas. O id puro fica para a área
// que recebe cartões.
export const columnSortId = (columnId: string) => `column:${columnId}`

interface BoardColumnProps {
  column: Column
  index: number
  columnCount: number
  tasks: Task[]
  canManage: boolean
  canCreate: boolean
  dragDisabled: boolean
  onOpenTask: (taskId: string) => void
  onCreateTask: (columnId: string, title: string) => Promise<void>
  onRename: (name: string) => void
  onChangeStatus: (status: ColumnStatus) => void
  onShift: (direction: -1 | 1) => void
  onDelete: () => void
}

function QuickAdd({
  onCreate,
}: {
  onCreate: (title: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (!title.trim() || saving) return

    setSaving(true)
    await onCreate(title.trim())
    setSaving(false)
    setTitle('')
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void submit()
    }

    if (event.key === 'Escape') {
      setOpen(false)
      setTitle('')
    }
  }

  if (!open) {
    return (
      <Button
        onClick={() => setOpen(true)}
        startIcon={<AddRounded />}
        color="inherit"
        sx={{
          justifyContent: 'flex-start',
          color: 'text.secondary',
          mx: 0.5,
          '&:hover': { color: 'text.primary' },
        }}
      >
        Adicionar tarefa
      </Button>
    )
  }

  return (
    <Box sx={{ px: 1 }}>
      <InputBase
        autoFocus
        multiline
        fullWidth
        placeholder="Título da tarefa"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={handleKey}
        onBlur={() => !title.trim() && setOpen(false)}
        inputProps={{ maxLength: 200, 'aria-label': 'Título da nova tarefa' }}
        sx={{
          p: 1.25,
          borderRadius: 2,
          bgcolor: 'background.paper',
          border: 2,
          borderColor: 'primary.main',
          fontSize: 14,
        }}
      />
      <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
        <Button
          size="small"
          variant="contained"
          onClick={() => void submit()}
          disabled={!title.trim() || saving}
        >
          Adicionar
        </Button>
        <Button
          size="small"
          color="inherit"
          onClick={() => {
            setOpen(false)
            setTitle('')
          }}
        >
          Cancelar
        </Button>
      </Box>
    </Box>
  )
}

export function BoardColumn(props: BoardColumnProps) {
  const { column, tasks, canManage, canCreate, dragDisabled } = props
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    disabled: dragDisabled,
  })
  // A coluna inteira é arrastável pelo cabeçalho, para mudar a ordem.
  const sortable = useSortable({
    id: columnSortId(column.id),
    data: { type: 'column', columnId: column.id },
    disabled: !canManage,
  })
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(column.name)

  function finishRename() {
    setRenaming(false)

    if (name.trim() && name.trim() !== column.name) props.onRename(name.trim())
    else setName(column.name)
  }

  const close = () => setAnchor(null)

  return (
    <Box
      component="section"
      aria-label={column.name}
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Translate.toString(sortable.transform),
        transition: sortable.transition,
      }}
      sx={{
        opacity: sortable.isDragging ? 0.4 : 1,
        width: COLUMN_WIDTH,
        flex: 'none',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: '100%',
        bgcolor: 'nexo.boardColumn',
        borderRadius: 3,
        outline: isOver ? '2px solid' : '2px solid transparent',
        outlineColor: isOver ? 'primary.main' : 'transparent',
        transition: 'outline-color 150ms',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          pl: 1.75,
          pr: 0.75,
          pt: 1.25,
          pb: 1,
          minHeight: 48,
          borderRadius: '12px 12px 0 0',
          cursor: canManage && !renaming ? 'grab' : undefined,
          touchAction: canManage ? 'manipulation' : undefined,
          '&:focus-visible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: -2,
          },
        }}
        {...(canManage && !renaming
          ? {
              ...sortable.attributes,
              ...sortable.listeners,
              'aria-roledescription': 'coluna arrastável',
              'aria-label': `Mover a coluna ${column.name}`,
            }
          : {})}
      >
        <Box
          aria-hidden
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            flex: 'none',
            bgcolor: STATUS_DOT[column.status],
          }}
        />
        {renaming ? (
          <InputBase
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={finishRename}
            onKeyDown={(event) => {
              if (event.key === 'Enter') finishRename()

              if (event.key === 'Escape') {
                setName(column.name)
                setRenaming(false)
              }
            }}
            inputProps={{ maxLength: 50, 'aria-label': 'Nome da coluna' }}
            sx={{
              flex: 1,
              fontSize: 14,
              fontWeight: 600,
              px: 0.75,
              borderRadius: 1,
              bgcolor: 'background.paper',
            }}
          />
        ) : (
          <Typography
            component="h2"
            noWrap
            sx={{ fontSize: 14, fontWeight: 600, flex: '0 1 auto' }}
          >
            {column.name}
          </Typography>
        )}
        {!renaming && (
          <Typography
            component="span"
            sx={{
              fontSize: 13,
              color: 'text.secondary',
              fontVariantNumeric: 'tabular-nums',
            }}
            aria-label={`${tasks.length} tarefas`}
          >
            {tasks.length}
          </Typography>
        )}
        {canManage && (
          <IconButton
            size="small"
            aria-label={`Opções da coluna ${column.name}`}
            onClick={(event) => setAnchor(event.currentTarget)}
            sx={{ ml: 'auto', color: 'text.secondary' }}
          >
            <MoreHorizRounded fontSize="small" />
          </IconButton>
        )}
      </Box>

      <Box
        ref={setNodeRef}
        sx={{ flex: 1, minHeight: 56, overflowY: 'auto', px: 1, pb: 0.5 }}
      >
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          <Box
            component="ul"
            sx={{
              m: 0,
              p: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
            }}
          >
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                disabled={dragDisabled}
                onOpen={props.onOpenTask}
              />
            ))}
          </Box>
        </SortableContext>
        {tasks.length === 0 && (
          <Typography
            sx={{
              fontSize: 13,
              color: 'text.secondary',
              textAlign: 'center',
              py: 2,
            }}
          >
            {dragDisabled ? 'Nenhuma tarefa aqui.' : 'Arraste tarefas para cá.'}
          </Typography>
        )}
      </Box>

      <Box sx={{ py: 1 }}>
        {canCreate && (
          <QuickAdd
            onCreate={(title) => props.onCreateTask(column.id, title)}
          />
        )}
      </Box>

      <Menu anchorEl={anchor} open={anchor !== null} onClose={close}>
        <MenuItem
          onClick={() => {
            close()
            setRenaming(true)
          }}
        >
          Renomear
        </MenuItem>
        <MenuItem
          disabled={props.index === 0}
          onClick={() => {
            close()
            props.onShift(-1)
          }}
        >
          Mover para a esquerda
        </MenuItem>
        <MenuItem
          disabled={props.index === props.columnCount - 1}
          onClick={() => {
            close()
            props.onShift(1)
          }}
        >
          Mover para a direita
        </MenuItem>
        <Divider />
        <ListSubheader sx={{ lineHeight: '32px', bgcolor: 'transparent' }}>
          Tipo da coluna
        </ListSubheader>
        {(Object.keys(STATUS_LABEL) as ColumnStatus[]).map((status) => (
          <MenuItem
            key={status}
            selected={status === column.status}
            onClick={() => {
              close()

              if (status !== column.status) props.onChangeStatus(status)
            }}
          >
            <ListItemIcon>
              {status === column.status && <CheckRounded fontSize="small" />}
            </ListItemIcon>
            {STATUS_LABEL[status]}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          disabled={props.columnCount <= 1}
          onClick={() => {
            close()
            props.onDelete()
          }}
          sx={{ color: 'error.main' }}
        >
          Excluir coluna
        </MenuItem>
      </Menu>
    </Box>
  )
}
