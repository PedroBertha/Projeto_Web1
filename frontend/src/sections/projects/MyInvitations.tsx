import MailOutlineRounded from '@mui/icons-material/MailOutlineRounded'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../../api/client'
import {
  listMyInvitations,
  type MyInvitation,
  respondMyInvitation,
} from '../../api/projects'

// Convites esperando resposta, no topo da tela de projetos. É por aqui que
// quem criou a conta depois de ser convidado entra no projeto.
export function MyInvitations({ onJoined }: { onJoined: () => void }) {
  const navigate = useNavigate()
  const [invitations, setInvitations] = useState<MyInvitation[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    listMyInvitations()
      .then(({ invitations: list }) => active && setInvitations(list))
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [])

  async function respond(
    invitation: MyInvitation,
    action: 'accept' | 'decline',
  ) {
    setBusy(invitation.id)
    setError(null)

    try {
      const { projectId } = await respondMyInvitation(invitation.id, action)
      setInvitations((prev) => prev.filter((i) => i.id !== invitation.id))

      if (action === 'accept') {
        onJoined()
        navigate(`/projetos/${projectId}`)
      }
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Ocorreu um erro inesperado.',
      )
    } finally {
      setBusy(null)
    }
  }

  if (invitations.length === 0) return null

  return (
    <Box
      component="section"
      aria-label="Convites para você"
      sx={{
        mb: 3,
        border: 1,
        borderColor: 'primary.main',
        borderRadius: 3,
        bgcolor: 'nexo.primarySoft',
        overflow: 'hidden',
      }}
    >
      {error && (
        <Alert severity="error" sx={{ borderRadius: 0 }}>
          {error}
        </Alert>
      )}
      {invitations.map((invitation, index) => (
        <Box
          key={invitation.id}
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: { xs: 1.5, sm: 2 },
            px: { xs: 2, sm: 2.5 },
            py: 1.75,
            borderTop: index ? 1 : 0,
            borderColor: 'divider',
          }}
        >
          <MailOutlineRounded sx={{ color: 'primary.main' }} />
          <Typography sx={{ flex: '1 1 240px', fontSize: 15 }}>
            {invitation.invitedBy?.name ?? 'Alguém'} convidou você para{' '}
            <Box component="strong" sx={{ fontWeight: 600 }}>
              {invitation.project.name}
            </Box>
            {invitation.role === 'ADMIN' ? ' como administrador' : ''}.
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
            <Button
              color="inherit"
              disabled={busy !== null}
              onClick={() => void respond(invitation, 'decline')}
            >
              Recusar
            </Button>
            <Button
              variant="contained"
              disabled={busy !== null}
              onClick={() => void respond(invitation, 'accept')}
            >
              {busy === invitation.id ? 'Entrando…' : 'Aceitar'}
            </Button>
          </Box>
        </Box>
      ))}
    </Box>
  )
}
