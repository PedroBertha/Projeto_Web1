import {
  closestCenter,
  closestCorners,
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import AddRounded from '@mui/icons-material/AddRounded'
import PersonAddAlt1Rounded from '@mui/icons-material/PersonAddAlt1Rounded'
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded'
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import InputBase from '@mui/material/InputBase'
import Link from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import Skeleton from '@mui/material/Skeleton'
import Snackbar from '@mui/material/Snackbar'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useRef, useState } from 'react'
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router'
import type { BoardColumn as Column, Task } from '../../api/projects'
import { AvatarStack } from '../../components/UserAvatar'
import { useProjects } from '../../layout/ProjectsContext'
import type { InviteReport } from '../projects/CreateProjectDialog'
import { useSession } from '../../session/SessionContext'
import { BoardColumn, COLUMN_WIDTH, columnSortId } from './BoardColumn'
import { TaskCardView } from './TaskCard'
import { MembersDrawer } from '../members/MembersDrawer'
import { DeleteProjectDialog } from './DeleteProjectDialog'
import { TaskDrawer } from '../task-details/TaskDrawer'
import { type Order, useBoard } from './useBoard'

const isColumnDrag = (data: unknown) =>
  (data as { type?: string } | undefined)?.type === 'column'

// Coluna arrastada só encontra colunas; cartão arrastado só encontra cartões
// e as áreas das colunas.
const collisionDetection: CollisionDetection = (args) => {
  const columnDrag = isColumnDrag(args.active.data.current)
  const droppableContainers = args.droppableContainers.filter(
    (container) => isColumnDrag(container.data.current) === columnDrag,
  )

  return columnDrag
    ? closestCenter({ ...args, droppableContainers })
    : closestCorners({ ...args, droppableContainers })
}

function ColumnPreview({ column, tasks }: { column: Column; tasks: Task[] }) {
  return (
    <Box
      sx={{
        width: COLUMN_WIDTH,
        p: 1,
        pt: 0,
        borderRadius: 3,
        bgcolor: 'nexo.boardColumn',
        transform: 'rotate(1deg)',
        boxShadow:
          '0 16px 36px -10px rgba(15,27,61,.35), 0 2px 6px rgba(15,27,61,.12)',
        cursor: 'grabbing',
      }}
    >
      <Typography sx={{ fontSize: 14, fontWeight: 600, px: 0.75, py: 1.5 }}>
        {column.name}{' '}
        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>
          {tasks.length}
        </Box>
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {tasks.slice(0, 3).map((task) => (
          <TaskCardView key={task.id} task={task} />
        ))}
      </Box>
    </Box>
  )
}

function findContainer(order: Order, id: string): string | undefined {
  if (id in order) return id

  return Object.keys(order).find((columnId) => order[columnId]!.includes(id))
}

function NewColumn({
  onCreate,
}: {
  onCreate: (name: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')

  async function submit() {
    if (!name.trim()) return

    await onCreate(name.trim())
    setName('')
  }

  return (
    <Box sx={{ width: COLUMN_WIDTH, flex: 'none' }}>
      {open ? (
        <Box sx={{ p: 1, borderRadius: 3, bgcolor: 'nexo.boardColumn' }}>
          <InputBase
            autoFocus
            fullWidth
            placeholder="Nome da coluna"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit()

              if (event.key === 'Escape') setOpen(false)
            }}
            inputProps={{ maxLength: 50, 'aria-label': 'Nome da nova coluna' }}
            sx={{
              px: 1.25,
              py: 0.75,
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
              disabled={!name.trim()}
              onClick={() => void submit()}
            >
              Criar coluna
            </Button>
            <Button size="small" color="inherit" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
          </Box>
        </Box>
      ) : (
        <Button
          fullWidth
          startIcon={<AddRounded />}
          onClick={() => setOpen(true)}
          color="inherit"
          sx={{
            justifyContent: 'flex-start',
            px: 1.75,
            minHeight: 48,
            borderRadius: 3,
            color: 'text.secondary',
            border: '1px dashed',
            borderColor: 'divider',
            '&:hover': {
              color: 'text.primary',
              borderColor: 'text.secondary',
              bgcolor: 'transparent',
            },
          }}
        >
          Nova coluna
        </Button>
      )}
    </Box>
  )
}

function DeleteColumnDialog({
  column,
  columns,
  taskCount,
  onCancel,
  onConfirm,
}: {
  column: Column | null
  columns: Column[]
  taskCount: number
  onCancel: () => void
  onConfirm: (moveTo?: string) => void
}) {
  const others = columns.filter((c) => c.id !== column?.id)
  const [moveTo, setMoveTo] = useState('')
  const target = moveTo || others[0]?.id || ''

  return (
    <Dialog open={column !== null} onClose={onCancel} fullWidth maxWidth="xs">
      <DialogTitle>Excluir “{column?.name}”?</DialogTitle>
      <DialogContent>
        {taskCount > 0 ? (
          <>
            <Typography sx={{ color: 'text.secondary', mb: 2.5 }}>
              {taskCount === 1
                ? 'A tarefa desta coluna vai'
                : `As ${taskCount} tarefas desta coluna vão`}{' '}
              para o fim da coluna escolhida.
            </Typography>
            <TextField
              select
              label="Mover tarefas para"
              value={target}
              onChange={(event) => setMoveTo(event.target.value)}
            >
              {others.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
          </>
        ) : (
          <Typography sx={{ color: 'text.secondary' }}>
            A coluna está vazia. Isso não pode ser desfeito.
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          color="error"
          variant="contained"
          onClick={() => onConfirm(taskCount > 0 ? target : undefined)}
        >
          Excluir coluna
        </Button>
      </DialogActions>
    </Dialog>
  )
}

// Avisa como foram os convites enviados ao criar o projeto. Some ao fechar e
// não volta se a página for recarregada.
function InviteReportSnackbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const report = (location.state as { invites?: InviteReport } | null)?.invites
  const shouldShow =
    report && (report.sent.length > 0 || report.failed.length > 0)

  if (!shouldShow) return null

  const close = () =>
    navigate(location.pathname, { replace: true, state: null })
  const sent =
    report.sent.length === 1
      ? `Convite enviado para ${report.sent[0]}.`
      : report.sent.length > 1
        ? `Convites enviados para ${report.sent.length} pessoas.`
        : ''

  return (
    <Snackbar
      open
      autoHideDuration={report.failed.length ? null : 6000}
      onClose={(_, reason) => reason !== 'clickaway' && close()}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert
        severity={report.failed.length ? 'warning' : 'success'}
        variant="filled"
        onClose={close}
        sx={{ maxWidth: 520 }}
      >
        {sent}
        {report.failed.map((f) => (
          <Box key={f.email}>
            Não foi possível convidar {f.email}: {f.message}
          </Box>
        ))}
      </Alert>
    </Snackbar>
  )
}

function BoardSkeleton() {
  return (
    <Box
      sx={{ display: 'flex', gap: 2, px: { xs: 2, sm: 4 }, pt: 3 }}
      aria-label="Carregando quadro"
    >
      {[4, 2, 3].map((cards, i) => (
        <Box
          key={i}
          sx={{
            width: COLUMN_WIDTH,
            flex: 'none',
            p: 1.25,
            borderRadius: 3,
            bgcolor: 'nexo.boardColumn',
          }}
        >
          <Skeleton width="45%" sx={{ mb: 1 }} />
          {Array.from({ length: cards }, (_, j) => (
            <Skeleton
              key={j}
              variant="rounded"
              height={76}
              sx={{ mb: 1, bgcolor: 'background.paper' }}
            />
          ))}
        </Box>
      ))}
    </Box>
  )
}

export function BoardPage() {
  const { projectId = '' } = useParams()
  const { user } = useSession()
  const { reload: reloadProjects } = useProjects()
  const board = useBoard(projectId)
  const navigate = useNavigate()
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)
  const [onlyMine, setOnlyMine] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Column | null>(null)
  const [membersOpen, setMembersOpen] = useState(false)
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false)
  const snapshot = useRef<Order | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  if (board.loadError) {
    const notFound = board.loadError.status === 404

    return (
      <Box component="main" sx={{ px: { xs: 2, sm: 4 }, py: 5, maxWidth: 560 }}>
        <Typography variant="h3" component="h1">
          {notFound ? 'Projeto não encontrado' : 'Não deu para abrir o quadro'}
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1, mb: 3 }}>
          {notFound
            ? 'Ele pode ter sido excluído, ou você não participa mais dele.'
            : board.loadError.message}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {!notFound && (
            <Button variant="contained" onClick={() => void board.reload()}>
              Tentar de novo
            </Button>
          )}
          <Button
            component={RouterLink}
            to="/projetos"
            variant={notFound ? 'contained' : 'text'}
          >
            Ver meus projetos
          </Button>
        </Box>
      </Box>
    )
  }

  const { project, columns, tasks, order } = board
  const canMove = board.can('MOVE_TASKS')
  const dragDisabled = !canMove || onlyMine
  const visible = (id: string) =>
    !onlyMine || tasks[id]?.assignee?.id === user.id

  function handleDragStart(event: DragStartEvent) {
    if (isColumnDrag(event.active.data.current)) {
      setActiveColumnId(
        (event.active.data.current as { columnId: string }).columnId,
      )
      return
    }

    setActiveId(String(event.active.id))
    snapshot.current = order
  }

  // Coluna solta: vai para o lugar da coluna sob o cursor.
  function handleColumnDragEnd({ active, over }: DragEndEvent) {
    setActiveColumnId(null)
    const columnId = (active.data.current as { columnId: string }).columnId
    const overId = (over?.data.current as { columnId?: string } | undefined)
      ?.columnId

    if (!overId || overId === columnId) return

    const target = columns.findIndex((c) => c.id === overId)
    void board.moveColumnTo(columnId, target)
  }

  // Ao passar sobre outra coluna, o cartão já muda de lista na tela.
  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over || isColumnDrag(active.data.current)) return

    const from = findContainer(order, String(active.id))
    const to = findContainer(order, String(over.id))

    if (!from || !to || from === to) return

    board.setOrder((prev) => {
      const source = prev[from]!.filter((id) => id !== active.id)
      const target = [...prev[to]!]
      const overIndex = target.indexOf(String(over.id))
      target.splice(
        overIndex < 0 ? target.length : overIndex,
        0,
        String(active.id),
      )

      return { ...prev, [from]: source, [to]: target }
    })
  }

  function handleDragEnd(event: DragEndEvent) {
    if (isColumnDrag(event.active.data.current)) {
      handleColumnDragEnd(event)
      return
    }

    const { active, over } = event
    setActiveId(null)
    const before = snapshot.current
    snapshot.current = null
    const id = String(active.id)

    if (!over || !before) {
      if (before) board.setOrder(before)
      return
    }

    const columnId = findContainer(order, id)

    if (!columnId) return

    let next = order
    const list = order[columnId]!
    const overIndex = list.indexOf(String(over.id))
    const fromIndex = list.indexOf(id)

    if (overIndex >= 0 && overIndex !== fromIndex) {
      next = { ...order, [columnId]: arrayMove(list, fromIndex, overIndex) }
    }

    const previousColumn = findContainer(before, id)
    const unchanged =
      previousColumn === columnId &&
      before[columnId]!.indexOf(id) === next[columnId]!.indexOf(id)

    if (unchanged) {
      board.setOrder(before)
      return
    }

    void board.commitMove(id, next)
  }

  const openTask = openTaskId ? (tasks[openTaskId] ?? null) : null
  const activeTask = activeId ? tasks[activeId] : undefined
  const activeColumn = activeColumnId
    ? columns.find((c) => c.id === activeColumnId)
    : undefined

  return (
    <Box
      component="main"
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        height: { md: '100dvh' },
      }}
    >
      <Box
        component="header"
        sx={{ px: { xs: 2, sm: 4 }, pt: { xs: 2.5, sm: 3.5 }, pb: 2.5 }}
      >
        <Box
          component="nav"
          aria-label="Trilha"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            fontSize: 13,
            color: 'text.secondary',
            mb: 1,
          }}
        >
          <Link
            component={RouterLink}
            to="/projetos"
            color="inherit"
            sx={{ fontWeight: 500 }}
          >
            Projetos
          </Link>
          <ChevronRightRounded sx={{ fontSize: 16 }} />
          <Box
            component="span"
            sx={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {project?.name ?? '…'}
          </Box>
        </Box>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            flexWrap: 'wrap',
          }}
        >
          <Box sx={{ mr: 'auto', minWidth: 0 }}>
            <Typography
              variant="h3"
              component="h1"
              sx={{ overflowWrap: 'anywhere' }}
            >
              {project ? project.name : <Skeleton width={260} />}
            </Typography>
            {project?.description && (
              <Typography
                sx={{ color: 'text.secondary', mt: 0.5, maxWidth: '65ch' }}
              >
                {project.description}
              </Typography>
            )}
          </Box>
          {project && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 1.25, sm: 2 },
                flexWrap: 'wrap',
              }}
            >
              <Box
                component="button"
                type="button"
                onClick={() => setMembersOpen(true)}
                aria-label={`Ver os ${project.members.length} membros`}
                sx={{
                  p: 0.25,
                  border: 0,
                  borderRadius: 99,
                  bgcolor: 'transparent',
                  cursor: 'pointer',
                  '&:focus-visible': {
                    outline: '2px solid',
                    outlineColor: 'primary.main',
                  },
                }}
              >
                <AvatarStack
                  people={project.members}
                  total={project.members.length}
                  size={30}
                />
              </Box>
              {project.myRole === 'ADMIN' && (
                <Button
                  variant="outlined"
                  startIcon={<PersonAddAlt1Rounded />}
                  onClick={() => setMembersOpen(true)}
                  sx={{ bgcolor: 'background.paper' }}
                >
                  Convidar
                </Button>
              )}
              {(project.createdById === null
                ? project.myRole === 'ADMIN'
                : project.createdById === user.id) && (
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteOutlineRounded />}
                  onClick={() => setDeleteProjectOpen(true)}
                  sx={{ bgcolor: 'background.paper' }}
                >
                  Excluir projeto
                </Button>
              )}
              <ToggleButtonGroup
                size="small"
                exclusive
                value={onlyMine ? 'mine' : 'all'}
                onChange={(_, value) => value && setOnlyMine(value === 'mine')}
                aria-label="Filtrar tarefas"
              >
                <ToggleButton
                  value="all"
                  sx={{ px: 1.5, textTransform: 'none' }}
                >
                  Todas
                </ToggleButton>
                <ToggleButton
                  value="mine"
                  sx={{ px: 1.5, textTransform: 'none' }}
                >
                  Minhas
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
          )}
        </Box>
      </Box>

      {!project ? (
        <BoardSkeleton />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => {
            setActiveId(null)
            setActiveColumnId(null)

            if (snapshot.current) board.setOrder(snapshot.current)

            snapshot.current = null
          }}
        >
          <Box
            sx={{
              flex: 1,
              minHeight: { xs: 420, md: 0 },
              display: 'flex',
              alignItems: 'flex-start',
              gap: 2,
              overflowX: 'auto',
              px: { xs: 2, sm: 4 },
              pb: 3,
              scrollPaddingInline: { xs: 16, sm: 32 },
              scrollSnapType: { xs: 'x proximity', md: 'none' },
              '& > section': { scrollSnapAlign: 'start' },
            }}
          >
            <SortableContext
              items={columns.map((c) => columnSortId(c.id))}
              strategy={horizontalListSortingStrategy}
            >
              {columns.map((column, index) => (
                <BoardColumn
                  key={column.id}
                  column={column}
                  index={index}
                  columnCount={columns.length}
                  tasks={(order[column.id] ?? [])
                    .filter(visible)
                    .map((id) => tasks[id]!)
                    .filter(Boolean)}
                  canManage={board.can('MANAGE_COLUMNS')}
                  canCreate={board.can('CREATE_TASKS')}
                  dragDisabled={dragDisabled}
                  onOpenTask={setOpenTaskId}
                  onCreateTask={async (columnId, title) => {
                    await board.createTask(columnId, title)
                    void reloadProjects()
                  }}
                  onRename={(name) =>
                    void board.updateColumn(column.id, { name })
                  }
                  onChangeStatus={(status) =>
                    void board.updateColumn(column.id, { status })
                  }
                  onShift={(direction) =>
                    void board.shiftColumn(column.id, direction)
                  }
                  onDelete={() => setDeleting(column)}
                />
              ))}
            </SortableContext>
            {board.can('MANAGE_COLUMNS') && (
              <NewColumn
                onCreate={(name) => board.createColumn(name, 'TODO')}
              />
            )}
            <Box aria-hidden sx={{ flex: 'none', width: { xs: 1, sm: 16 } }} />
          </Box>
          <DragOverlay
            dropAnimation={{
              duration: 180,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {activeTask ? (
              <Box sx={{ width: COLUMN_WIDTH - 16 }}>
                <TaskCardView task={activeTask} overlay />
              </Box>
            ) : activeColumn ? (
              <ColumnPreview
                column={activeColumn}
                tasks={(order[activeColumn.id] ?? [])
                  .filter(visible)
                  .map((id) => tasks[id]!)
                  .filter(Boolean)}
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {project && (
        <TaskDrawer
          projectId={project.id}
          task={openTask}
          columns={columns}
          members={project.members}
          myUserId={user.id}
          canEditAny={board.can('EDIT_TASKS')}
          canAssign={board.can('ASSIGN_TASKS')}
          canMove={canMove}
          canDelete={board.can('DELETE_TASKS')}
          canUploadAttachments={board.can('UPLOAD_ATTACHMENTS')}
          isAdmin={project.myRole === 'ADMIN'}
          onClose={() => setOpenTaskId(null)}
          onSave={board.updateTask}
          onMove={board.moveToColumn}
          onDelete={async (taskId) => {
            setOpenTaskId(null)
            await board.deleteTask(taskId)
            void reloadProjects()
          }}
        />
      )}

      <DeleteColumnDialog
        key={deleting?.id ?? 'none'}
        column={deleting}
        columns={columns}
        taskCount={deleting ? (order[deleting.id]?.length ?? 0) : 0}
        onCancel={() => setDeleting(null)}
        onConfirm={(moveTo) => {
          const id = deleting!.id
          setDeleting(null)
          void board.deleteColumn(id, moveTo)
        }}
      />

      {project && (
        <MembersDrawer
          open={membersOpen}
          project={project}
          onClose={() => setMembersOpen(false)}
          onChanged={() => {
            void board.reload()
            void reloadProjects()
          }}
          onLeft={() => {
            void reloadProjects()
            navigate('/projetos', { replace: true })
          }}
        />
      )}

      {project && (
        <DeleteProjectDialog
          open={deleteProjectOpen}
          project={project}
          onClose={() => setDeleteProjectOpen(false)}
          onDeleted={() => {
            setDeleteProjectOpen(false)
            void reloadProjects()
            navigate('/projetos', { replace: true })
          }}
        />
      )}

      <InviteReportSnackbar />

      <Snackbar
        open={board.actionError !== null}
        autoHideDuration={6000}
        onClose={board.clearActionError}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity="error"
          variant="filled"
          onClose={board.clearActionError}
        >
          {board.actionError}
        </Alert>
      </Snackbar>
    </Box>
  )
}
