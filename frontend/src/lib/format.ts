import type { TaskPriority } from '../api/projects'

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Média',
  HIGH: 'Alta',
  URGENT: 'Urgente',
}

export const PRIORITIES: TaskPriority[] = ['URGENT', 'HIGH', 'MEDIUM', 'LOW']

// Data de hoje no fuso do navegador, no formato AAAA-MM-DD da API.
export function todayIso(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000

  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

const shortDate = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

const shortDateWithYear = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

// "6 de dez." -> "6 dez", mais curto para cartões.
export function formatDay(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`)
  const sameYear = iso.slice(0, 4) === todayIso().slice(0, 4)
  const text = (sameYear ? shortDate : shortDateWithYear).format(date)

  return text.replace(/ de /g, ' ').replace('.', '')
}

export type DueState = 'overdue' | 'today' | 'soon' | 'later'

export function dueState(iso: string): DueState {
  const today = todayIso()

  if (iso < today) return 'overdue'

  if (iso === today) return 'today'

  const inThreeDays = new Date(`${today}T00:00:00Z`)
  inThreeDays.setUTCDate(inThreeDays.getUTCDate() + 3)

  return iso <= inThreeDays.toISOString().slice(0, 10) ? 'soon' : 'later'
}

const relative = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

export function timeAgo(isoDateTime: string): string {
  const seconds = (new Date(isoDateTime).getTime() - Date.now()) / 1000
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]

  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) {
      return relative.format(Math.round(seconds / size), unit)
    }
  }

  return 'agora'
}
