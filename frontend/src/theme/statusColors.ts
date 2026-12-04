import type { ColumnStatus } from '../api/projects'

export const STATUS_LABEL: Record<ColumnStatus, string> = {
  TODO: 'A fazer',
  IN_PROGRESS: 'Em andamento',
  DONE: 'Concluído',
}

export const STATUS_DOT: Record<ColumnStatus, string> = {
  TODO: 'text.secondary',
  IN_PROGRESS: 'primary.main',
  DONE: 'success.main',
}
