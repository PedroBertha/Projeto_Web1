import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, Navigate, useLocation } from 'react-router'
import { CardLayout } from '../auth/CardLayout'
import { EnvelopeIcon } from '../auth/StatusIcons'
import {
  RESEND_COOLDOWN_SECONDS,
  useResendConfirmation,
} from '../auth/useResendConfirmation'

// Aberta logo depois do cadastro, com o e-mail recebido da tela anterior.
export function CheckEmailPage() {
  const location = useLocation()
  const email = (location.state as { email?: string } | null)?.email
  // O e-mail do cadastro acabou de sair: espera um minuto para reenviar.
  const { cooldown, sending, sent, error, resend } = useResendConfirmation(
    RESEND_COOLDOWN_SECONDS,
  )

  if (!email) return <Navigate to="/login" replace />

  return (
    <CardLayout>
      <EnvelopeIcon />
      <Typography variant="h4" component="h1" sx={{ mt: 2 }}>
        Confira seu e-mail
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 1 }}>
        Mandamos um link de confirmação para{' '}
        <Typography
          component="strong"
          sx={{ color: 'text.primary', fontWeight: 600 }}
        >
          {email}
        </Typography>
        . Ele vale por 24 horas.
      </Typography>

      {sent && (
        <Alert severity="success" sx={{ mt: 2, textAlign: 'left' }}>
          Enviamos um novo link.
        </Alert>
      )}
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
        onClick={() => resend(email)}
      >
        {sending
          ? 'Enviando…'
          : cooldown > 0
            ? `Reenviar e-mail (${cooldown} s)`
            : 'Reenviar e-mail'}
      </Button>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
        Não chegou? Veja a caixa de spam. E-mail errado?{' '}
        <Link component={RouterLink} to="/cadastro">
          Criar outra conta
        </Link>
      </Typography>
    </CardLayout>
  )
}
