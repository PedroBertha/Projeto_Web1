import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router'
import { getCurrentUser, logout, type User } from '../../api/auth'
import { ApiError } from '../../api/client'
import {
  acceptInvitation,
  declineInvitation,
  getInvitation,
  type PublicInvitation,
} from '../../api/projects'
import { CardLayout } from '../auth/CardLayout'
import { EnvelopeIcon } from '../auth/StatusIcons'

type Load =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; invitation: PublicInvitation; user: User | null }

const CLOSED: Record<string, { title: string; text: string }> = {
  ACCEPTED: {
    title: 'Convite já aceito',
    text: 'Este convite já foi usado. Entre na sua conta para ver o projeto.',
  },
  DECLINED: {
    title: 'Convite recusado',
    text: 'Este convite foi recusado. Se mudou de ideia, peça um novo a quem convidou.',
  },
  REVOKED: {
    title: 'Convite cancelado',
    text: 'Quem convidou cancelou este convite.',
  },
  EXPIRED: {
    title: 'Convite expirado',
    text: 'Convites valem por 7 dias. Peça um novo a quem convidou.',
  },
}

const message = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Ocorreu um erro inesperado.'

// Página aberta pelo link do e-mail de convite. Mostra o projeto e deixa
// aceitar (com a conta do e-mail convidado) ou recusar.
export function InvitationPage() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const [load, setLoad] = useState<Load>({ kind: 'loading' })
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [declined, setDeclined] = useState(false)

  useEffect(() => {
    let active = true

    Promise.all([
      getInvitation(token),
      getCurrentUser().then(
        ({ user }) => user,
        () => null,
      ),
    ])
      .then(([{ invitation }, user]) => {
        if (active) setLoad({ kind: 'ready', invitation, user })
      })
      .catch((caught: unknown) => {
        if (!active) return

        setLoad({
          kind: 'error',
          message:
            caught instanceof ApiError && caught.status === 404
              ? 'Este link de convite não existe. Confira se copiou o endereço inteiro.'
              : message(caught),
        })
      })

    return () => {
      active = false
    }
  }, [token])

  if (load.kind === 'loading') {
    return (
      <CardLayout>
        <CircularProgress size={28} aria-label="Carregando convite" />
      </CardLayout>
    )
  }

  if (load.kind === 'error') {
    return (
      <CardLayout>
        <Typography variant="h4" component="h1">
          Convite não encontrado
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1, mb: 3 }}>
          {load.message}
        </Typography>
        <Button component={RouterLink} to="/login" variant="outlined" fullWidth>
          Ir para o login
        </Button>
      </CardLayout>
    )
  }

  const { invitation, user } = load
  const closed = declined ? CLOSED.DECLINED : CLOSED[invitation.status]
  const here = `/convites/${token}`

  if (closed) {
    return (
      <CardLayout>
        <Typography variant="h4" component="h1">
          {closed.title}
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1, mb: 3 }}>
          {closed.text}
        </Typography>
        <Button
          component={RouterLink}
          to="/projetos"
          variant="outlined"
          fullWidth
        >
          Ver meus projetos
        </Button>
      </CardLayout>
    )
  }

  const sameAccount = user?.email.toLowerCase() === invitation.email

  async function handleAccept() {
    setBusy('accept')
    setError(null)

    try {
      const { projectId } = await acceptInvitation(token)
      navigate(`/projetos/${projectId}`, { replace: true })
    } catch (caught) {
      setError(message(caught))
      setBusy(null)
    }
  }

  async function handleDecline() {
    setBusy('decline')
    setError(null)

    try {
      await declineInvitation(token)
      setDeclined(true)
    } catch (caught) {
      setError(message(caught))
    } finally {
      setBusy(null)
    }
  }

  async function switchAccount() {
    await logout().catch(() => undefined)
    navigate('/login', { state: { from: here } })
  }

  return (
    <CardLayout>
      <EnvelopeIcon />
      <Typography variant="h4" component="h1" sx={{ mt: 2 }}>
        Convite para {invitation.project.name}
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 1 }}>
        {invitation.invitedBy?.name ?? 'Alguém'} convidou{' '}
        <Box component="strong" sx={{ color: 'text.primary', fontWeight: 600 }}>
          {invitation.email}
        </Box>{' '}
        para participar como{' '}
        {invitation.role === 'ADMIN' ? 'administrador' : 'membro'}.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mt: 2, textAlign: 'left' }}>
          {error}
        </Alert>
      )}

      {user && !sameAccount && (
        <Alert severity="warning" sx={{ mt: 2, textAlign: 'left' }}>
          Você está conectado como {user.email}. Para aceitar, entre com{' '}
          {invitation.email}.
        </Alert>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mt: 3 }}>
        {sameAccount ? (
          <Button
            variant="contained"
            size="large"
            onClick={handleAccept}
            disabled={busy !== null}
          >
            {busy === 'accept' ? 'Entrando no projeto…' : 'Aceitar convite'}
          </Button>
        ) : user ? (
          <Button variant="contained" size="large" onClick={switchAccount}>
            Entrar com outra conta
          </Button>
        ) : (
          <>
            <Button
              component={RouterLink}
              to="/login"
              state={{ from: here }}
              variant="contained"
              size="large"
            >
              Entrar para aceitar
            </Button>
            <Button
              component={RouterLink}
              to="/cadastro"
              state={{
                email: invitation.email,
                projectName: invitation.project.name,
              }}
              variant="outlined"
              size="large"
            >
              Criar conta com {invitation.email}
            </Button>
          </>
        )}
        <Button
          color="inherit"
          onClick={handleDecline}
          disabled={busy !== null}
        >
          {busy === 'decline' ? 'Recusando…' : 'Recusar convite'}
        </Button>
      </Box>
      {!user && (
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
          Ainda não tem conta? Crie uma com este e-mail. Depois de confirmá-lo,
          o convite aparece na sua lista de projetos.
        </Typography>
      )}
    </CardLayout>
  )
}
