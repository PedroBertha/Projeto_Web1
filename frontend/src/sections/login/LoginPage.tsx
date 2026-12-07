import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router'
import { GOOGLE_LOGIN_URL, login, resendConfirmation } from '../../api/auth'
import { ApiError } from '../../api/client'
import { GoogleIcon } from '../../components/GoogleIcon'
import { AuthLayout } from '../auth/AuthLayout'
import { useGoogleLogin } from '../auth/useGoogleLogin'
import { googleErrorMessage } from './loginErrors'

type Feedback =
  | { kind: 'error'; message: string }
  | { kind: 'not-verified' }
  | { kind: 'resent' }

interface FieldErrors {
  login?: string
  password?: string
}

function validate(loginValue: string, password: string): FieldErrors {
  const errors: FieldErrors = {}

  if (!loginValue.trim()) errors.login = 'Informe seu e-mail ou usuário.'

  if (!password) errors.password = 'Informe sua senha.'

  return errors
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  // Volta para a tela que pediu o login (ex.: o link de um convite).
  const from = (location.state as { from?: string } | null)?.from
  const returnTo = from?.startsWith('/') && !from.startsWith('//') ? from : '/'
  const google = useGoogleLogin()
  const [searchParams] = useSearchParams()
  const [loginValue, setLoginValue] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [feedback, setFeedback] = useState<Feedback | null>(() => {
    const message = googleErrorMessage(searchParams.get('erro'))

    return message ? { kind: 'error', message } : null
  })
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)

  const isEmail = loginValue.includes('@')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validate(loginValue, password)
    setFieldErrors(errors)

    if (errors.login || errors.password) return

    setSubmitting(true)
    setFeedback(null)

    try {
      await login({ login: loginValue.trim(), password })
      navigate(returnTo, { replace: true })
    } catch (error) {
      setPassword('')

      if (error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED') {
        setFeedback({ kind: 'not-verified' })
      } else if (
        error instanceof ApiError &&
        error.code === 'INVALID_CREDENTIALS'
      ) {
        setFeedback({
          kind: 'error',
          message: 'E-mail, usuário ou senha incorretos.',
        })
      } else {
        const message =
          error instanceof ApiError
            ? error.message
            : 'Ocorreu um erro inesperado.'
        setFeedback({ kind: 'error', message })
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    setResending(true)

    try {
      await resendConfirmation(loginValue.trim())
      setFeedback({ kind: 'resent' })
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Ocorreu um erro inesperado.'
      setFeedback({ kind: 'error', message })
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout
      headline="Organize projetos com quem trabalha com você."
      description="Crie quadros, distribua tarefas e acompanhe prazos em colunas que você mesmo define."
    >
      <Typography variant="h3" component="h1">
        Entrar
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.75, mb: 3 }}>
        Bem-vindo de volta ao Nexo.
      </Typography>

      <Button
        href={GOOGLE_LOGIN_URL}
        variant="outlined"
        color="inherit"
        size="large"
        fullWidth
        startIcon={<GoogleIcon />}
        sx={{ borderColor: 'divider', bgcolor: 'background.paper' }}
        onClick={google.handleClick}
        disabled={google.checking}
      >
        {google.checking ? 'Abrindo o Google…' : 'Entrar com Google'}
      </Button>
      {google.error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {google.error}
        </Alert>
      )}

      <Divider sx={{ my: 2.5, color: 'text.secondary', fontSize: 13 }}>
        ou com e-mail
      </Divider>

      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        sx={{ display: 'grid', gap: 2 }}
      >
        <TextField
          id="login"
          label="E-mail ou usuário"
          autoComplete="username"
          autoFocus
          value={loginValue}
          onChange={(event) => setLoginValue(event.target.value)}
          error={Boolean(fieldErrors.login)}
          helperText={fieldErrors.login}
        />
        <Box>
          <TextField
            id="password"
            label="Senha"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={Boolean(fieldErrors.password)}
            helperText={fieldErrors.password}
          />
          <Box sx={{ textAlign: 'right', mt: 0.75 }}>
            <Link
              component={RouterLink}
              to="/esqueci-senha"
              // Leva o e-mail já digitado para não pedir de novo.
              state={
                loginValue.includes('@') ? { email: loginValue.trim() } : null
              }
              variant="body2"
            >
              Esqueci a senha
            </Link>
          </Box>
        </Box>

        {feedback?.kind === 'error' && (
          <Alert severity="error">{feedback.message}</Alert>
        )}

        {feedback?.kind === 'not-verified' && (
          <Alert
            severity="warning"
            action={
              isEmail ? (
                <Button
                  color="inherit"
                  size="small"
                  onClick={handleResend}
                  disabled={resending}
                >
                  {resending ? 'Enviando…' : 'Reenviar'}
                </Button>
              ) : undefined
            }
          >
            Confirme seu e-mail antes de entrar.
            {isEmail
              ? ' Não achou o link? Podemos mandar outro.'
              : ' Para receber outro link, entre com o e-mail em vez do usuário.'}
          </Alert>
        )}

        {feedback?.kind === 'resent' && (
          <Alert severity="success">
            Se a conta ainda não estiver confirmada, um novo link chega em
            instantes.
          </Alert>
        )}

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={submitting}
        >
          {submitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </Box>

      <Typography sx={{ color: 'text.secondary', textAlign: 'center', mt: 3 }}>
        Ainda não tem conta?{' '}
        <Link component={RouterLink} to="/cadastro">
          Criar conta
        </Link>
      </Typography>
    </AuthLayout>
  )
}
