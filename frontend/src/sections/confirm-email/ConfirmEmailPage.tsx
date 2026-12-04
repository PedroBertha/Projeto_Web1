import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type FormEvent } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router'
import { confirmEmail, type User } from '../../api/auth'
import { ApiError } from '../../api/client'
import { CardLayout } from '../auth/CardLayout'
import { CheckIcon, WarningIcon } from '../auth/StatusIcons'
import { useResendConfirmation } from '../auth/useResendConfirmation'

type State =
  | { status: 'loading' }
  | { status: 'confirmed'; user: User }
  | { status: 'invalid' }
  | { status: 'error'; message: string }

// O token é de uso único. O StrictMode monta o efeito duas vezes no
// desenvolvimento, então a mesma chamada é reaproveitada por token.
const requests = new Map<string, Promise<{ user: User }>>()

function confirmOnce(token: string) {
  let request = requests.get(token)

  if (!request) {
    request = confirmEmail(token)
    requests.set(token, request)
  }

  return request
}

export function ConfirmEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [state, setState] = useState<State>(() =>
    token ? { status: 'loading' } : { status: 'invalid' },
  )

  useEffect(() => {
    if (!token) return

    let active = true

    confirmOnce(token).then(
      ({ user }) => active && setState({ status: 'confirmed', user }),
      (error: unknown) => {
        if (!active) return

        if (
          error instanceof ApiError &&
          (error.code === 'INVALID_OR_EXPIRED_TOKEN' ||
            error.code === 'VALIDATION_ERROR')
        ) {
          setState({ status: 'invalid' })
        } else {
          setState({
            status: 'error',
            message:
              error instanceof ApiError
                ? error.message
                : 'Ocorreu um erro inesperado.',
          })
        }
      },
    )

    return () => {
      active = false
    }
  }, [token])

  return (
    <CardLayout>
      {state.status === 'loading' && (
        <Box sx={{ py: 4 }} role="status">
          <CircularProgress />
          <Typography sx={{ color: 'text.secondary', mt: 2 }}>
            Confirmando seu e-mail…
          </Typography>
        </Box>
      )}
      {state.status === 'confirmed' && <Confirmed user={state.user} />}
      {state.status === 'invalid' && <InvalidLink />}
      {state.status === 'error' && (
        <>
          <WarningIcon />
          <Typography variant="h4" component="h1" sx={{ mt: 2 }}>
            Não deu para confirmar agora
          </Typography>
          <Alert severity="error" sx={{ mt: 2, textAlign: 'left' }}>
            {state.message}
          </Alert>
          <Button
            variant="contained"
            size="large"
            fullWidth
            sx={{ mt: 3 }}
            onClick={() => window.location.reload()}
          >
            Tentar de novo
          </Button>
        </>
      )}
    </CardLayout>
  )
}

function Confirmed({ user }: { user: User }) {
  const firstName = user.name.split(' ')[0]

  return (
    <>
      <CheckIcon />
      <Typography variant="h4" component="h1" sx={{ mt: 2 }}>
        E-mail confirmado
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 1 }}>
        Tudo certo, {firstName}. Sua conta está ativa.
      </Typography>
      <Button
        component={RouterLink}
        to="/"
        variant="contained"
        size="large"
        fullWidth
        sx={{ mt: 3 }}
      >
        Ir para meus projetos
      </Button>
    </>
  )
}

// Link vencido, já usado ou incompleto: pede o e-mail para mandar outro.
function InvalidLink() {
  const [email, setEmail] = useState('')
  const { cooldown, sending, sent, error, resend } = useResendConfirmation()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (email.trim()) resend(email.trim().toLowerCase())
  }

  return (
    <>
      <WarningIcon />
      <Typography variant="h4" component="h1" sx={{ mt: 2 }}>
        Link inválido ou vencido
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 1 }}>
        O link vale por 24 horas e só pode ser usado uma vez. Informe seu e-mail
        para receber outro.
      </Typography>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        sx={{ display: 'grid', gap: 2, mt: 3, textAlign: 'left' }}
      >
        <TextField
          id="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        {sent && (
          <Alert severity="success">
            Se a conta ainda não estiver confirmada, um novo link chega em
            instantes.
          </Alert>
        )}
        {error && <Alert severity="error">{error}</Alert>}
        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={sending || cooldown > 0 || !email.trim()}
        >
          {sending
            ? 'Enviando…'
            : cooldown > 0
              ? `Enviar novo link (${cooldown} s)`
              : 'Enviar novo link'}
        </Button>
      </Box>
      <Typography variant="body2" sx={{ mt: 2 }}>
        <Link component={RouterLink} to="/login">
          Voltar para o login
        </Link>
      </Typography>
    </>
  )
}
