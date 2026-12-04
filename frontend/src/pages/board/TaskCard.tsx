import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import CalendarTodayOutlined from '@mui/icons-material/CalendarTodayOutlined'
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Typography from '@mui/material/Typography'
import type { Task } from '../../api/projects'
import { UserAvatar } from '../../components/UserAvatar'
import { priorityColors } from '../../theme/tokens'
import { dueState, formatDay, PRIORITY_LABEL } from '../../lib/format'

function DueDate({ task }: { task: Task }) {
  if (!task.dueDate) return null

  const state = task.completedAt ? 'later' : dueState(task.dueDate)
  const label =
    state === 'overdue'
      ? `Atrasada · ${formatDay(task.dueDate)}`
      : state === 'today'
        ? 'Vence hoje'
        : formatDay(task.dueDate)

  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        fontSize: 12,
        fontWeight: state === 'overdue' || state === 'today' ? 600 : 500,
        color:
          state === 'overdue'
            ? 'error.main'
            : state === 'today' || state === 'soon'
              ? 'warning.main'
              : 'text.secondary',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <CalendarTodayOutlined sx={{ fontSize: 13 }} />
      {label}
    </Box>
  )
}

interface TaskCardViewProps {
  task: Task
  dragging?: boolean
  overlay?: boolean
}

// Aparência do cartão, usada no quadro e na sombra que segue o cursor.
export function TaskCardView({ task, dragging, overlay }: TaskCardViewProps) {
  const done = task.completedAt !== null

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2,
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        boxShadow: overlay
          ? '0 12px 28px -8px rgba(15,27,61,.35), 0 2px 6px rgba(15,27,61,.12)'
          : '0 1px 2px rgba(15,27,61,.06)',
        transform: overlay ? 'rotate(1.5deg)' : undefined,
        opacity: dragging ? 0.35 : 1,
        cursor: overlay ? 'grabbing' : undefined,
        textAlign: 'left',
        width: '100%',
      }}
    >
      <Typography
        sx={{
          fontSize: 14,
          fontWeight: 500,
          lineHeight: 1.4,
          color: done ? 'text.secondary' : 'text.primary',
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          overflowWrap: 'anywhere',
        }}
      >
        {done && (
          <CheckCircleRounded
            aria-label="Concluída"
            sx={{
              fontSize: 15,
              color: 'success.main',
              verticalAlign: '-2px',
              mr: 0.5,
            }}
          />
        )}
        {task.title}
      </Typography>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.25,
          mt: 1.25,
          minHeight: 24,
        }}
      >
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            fontSize: 12,
            fontWeight: 600,
            color: 'text.secondary',
          }}
        >
          <Box
            aria-hidden
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: priorityColors[task.priority],
            }}
          />
          {PRIORITY_LABEL[task.priority]}
        </Box>
        <DueDate task={task} />
        {task.assignee && (
          <Box sx={{ ml: 'auto' }}>
            <UserAvatar person={task.assignee} size={24} />
          </Box>
        )}
      </Box>
    </Box>
  )
}

interface TaskCardProps {
  task: Task
  disabled: boolean
  onOpen: (taskId: string) => void
}

export function TaskCard({ task, disabled, onOpen }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled,
  })

  return (
    <Box
      component="li"
      ref={setNodeRef}
      sx={{
        listStyle: 'none',
        transform: CSS.Translate.toString(transform),
        transition,
      }}
    >
      <ButtonBase
        {...attributes}
        {...listeners}
        aria-roledescription={disabled ? undefined : 'cartão arrastável'}
        aria-label={`${task.title}, prioridade ${PRIORITY_LABEL[task.priority].toLowerCase()}`}
        onClick={() => onOpen(task.id)}
        sx={{
          display: 'block',
          width: '100%',
          borderRadius: 2,
          touchAction: disabled ? 'auto' : 'manipulation',
          '&:hover > div': { borderColor: 'text.secondary' },
          '&.Mui-focusVisible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
            outlineOffset: 2,
          },
        }}
      >
        <TaskCardView task={task} dragging={isDragging} />
      </ButtonBase>
    </Box>
  )
}
