import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type FormEvent } from 'react'
import { Link as RouterLink, useLocation } from 'react-router'
import { forgotPassword } from '../../api/auth'
import { ApiError } from '../../api/client'
import { CardLayout } from '../auth/CardLayout'
import { EnvelopeIcon } from '../auth/StatusIcons'
import { isValidEmail } from '../register/registerValidation'

export const FORGOT_COOLDOWN_SECONDS = 60

// Pede o link de nova senha. A resposta é sempre a mesma, exista ou não a
// conta, para a tela não revelar quais e-mails estão cadastrados.
export function ForgotPasswordPage() {
  const location = useLocation()
  // O login manda o que a pessoa digitou, quando é um e-mail.
  const initialEmail = (location.state as { email?: string } | null)?.email
  const [email, setEmail] = useState(initialEmail ?? '')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return

    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000)

    return () => clearTimeout(timer)
  }, [cooldown])

  async function send(address: string) {
    setSending(true)
    setError(null)

    try {
      await forgotPassword(address)
      setSentTo(address)
      setCooldown(FORGOT_COOLDOWN_SECONDS)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Ocorreu um erro inesperado.',
      )
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim().toLowerCase()

    if (!address) {
      setFieldError('Informe seu e-mail.')
      return
    }

    if (!isValidEmail(address)) {
      setFieldError('Informe um e-mail válido.')
      return
    }

    void send(address)
  }

  if (sentTo) {
    return (
      <CardLayout>
        <EnvelopeIcon />
        <Typography variant="h4" component="h1" sx={{ mt: 2 }}>
          Confira seu e-mail
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1 }}>
          Se houver uma conta com{' '}
          <Box component="b" sx={{ color: 'text.primary' }}>
            {sentTo}
          </Box>
          , enviamos um link para criar uma nova senha. Ele vale por 1 hora.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mt: 2, textAlign: 'left' }}>
            {error}
          </Alert>
        )}
        <Button
          variant="outlined"
          size="large"
          fullWidth
          sx={{ mt: 3 }}
          disabled={sending || cooldown > 0}
          onClick={() => void send(sentTo)}
        >
          {sending
            ? 'Enviando…'
            : cooldown > 0
              ? `Reenviar e-mail (${cooldown} s)`
              : 'Reenviar e-mail'}
        </Button>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
          Não chegou? Veja a caixa de spam ou{' '}
          <Link
            component="button"
            type="button"
            variant="body2"
            onClick={() => {
              setSentTo(null)
              setError(null)
            }}
          >
            use outro e-mail
          </Link>
          .
        </Typography>
        <Typography variant="body2" sx={{ mt: 2 }}>
          <Link component={RouterLink} to="/login">
            Voltar para o login
          </Link>
        </Typography>
      </CardLayout>
    )
  }

  return (
    <CardLayout>
      <Box sx={{ textAlign: 'left' }}>
        <Typography variant="h4" component="h1">
          Esqueceu a senha?
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1 }}>
          Informe o e-mail da conta. Se ele existir, enviamos um link para criar
          uma nova.
        </Typography>
        <Box
          component="form"
          noValidate
          onSubmit={handleSubmit}
          sx={{ display: 'grid', gap: 2, mt: 3 }}
        >
          <TextField
            id="email"
            label="E-mail"
            type="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setFieldError(null)
            }}
            error={Boolean(fieldError)}
            helperText={fieldError}
          />
          {error && <Alert severity="error">{error}</Alert>}
          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={sending}
          >
            {sending ? 'Enviando…' : 'Enviar link'}
          </Button>
        </Box>
        <Typography variant="body2" sx={{ mt: 2.5, textAlign: 'center' }}>
          <Link component={RouterLink} to="/login">
            Voltar para o login
          </Link>
        </Typography>
      </Box>
    </CardLayout>
  )
}
