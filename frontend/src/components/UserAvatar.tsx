import Avatar from '@mui/material/Avatar'
import AvatarGroup from '@mui/material/AvatarGroup'
import Tooltip from '@mui/material/Tooltip'
import type { PersonSummary } from '../api/projects'

// Tons fixos para as iniciais: a mesma pessoa tem sempre a mesma cor.
const TONES = ['#2D5BE3', '#0E8A6E', '#B5478A', '#C2410C', '#6D4FD6', '#0F7490']

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? '?'
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : ''

  return (first + last).toUpperCase()
}

interface UserAvatarProps {
  person: PersonSummary
  size?: number
  tooltip?: boolean
}

export function UserAvatar({
  person,
  size = 28,
  tooltip = true,
}: UserAvatarProps) {
  const avatar = (
    <Avatar
      alt={person.name}
      src={person.avatarUrl ?? undefined}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        fontWeight: 600,
        bgcolor: TONES[person.id % TONES.length],
        color: '#fff',
      }}
    >
      {initials(person.name)}
    </Avatar>
  )

  return tooltip ? <Tooltip title={person.name}>{avatar}</Tooltip> : avatar
}

interface AvatarStackProps {
  people: PersonSummary[]
  total?: number
  size?: number
}

export function AvatarStack({ people, total, size = 26 }: AvatarStackProps) {
  return (
    <AvatarGroup
      max={4}
      total={total ?? people.length}
      sx={{
        justifyContent: 'flex-end',
        '& .MuiAvatar-root': {
          width: size,
          height: size,
          fontSize: size * 0.4,
          borderColor: 'background.paper',
        },
      }}
    >
      {people.map((person) => (
        <UserAvatar key={person.id} person={person} size={size} />
      ))}
    </AvatarGroup>
  )
}
