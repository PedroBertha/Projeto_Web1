import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router'
import { resetPassword } from '../../api/auth'
import { ApiError } from '../../api/client'
import { PasswordStrength } from '../../components/PasswordStrength'
import { CardLayout } from '../auth/CardLayout'
import { WarningIcon } from '../auth/StatusIcons'
import { validateNewPassword } from '../register/registerValidation'

// Mesmo formato do token no backend: 32 bytes em base64url.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

interface Errors {
  password?: string
  confirm?: string
}

// Aberta pelo link do e-mail (/nova-senha?token=...). O token só é enviado
// junto com a senha nova, então abrir o link não gasta o token.
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(() => !TOKEN_PATTERN.test(token))
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Errors = {}
    const passwordError = validateNewPassword(password)

    if (passwordError) found.password = passwordError

    if (!confirm) found.confirm = 'Repita a senha.'
    else if (confirm !== password) found.confirm = 'As senhas não são iguais.'

    setErrors(found)
    setFormError(null)

    if (found.password || found.confirm) return

    setSubmitting(true)

    try {
      await resetPassword(token, password)
      navigate('/projetos', { replace: true })
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.code === 'INVALID_OR_EXPIRED_TOKEN' ||
          caught.code === 'VALIDATION_ERROR')
      ) {
        setInvalid(true)
      } else {
        setFormError(
          caught instanceof ApiError
            ? caught.message
            : 'Ocorreu um erro inesperado.',
        )
      }

      setSubmitting(false)
    }
  }

  if (invalid) {
    return (
      <CardLayout>
        <WarningIcon />
        <Typography variant="h4" component="h1" sx={{ mt: 2 }}>
          Link inválido ou vencido
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1 }}>
          O link vale por 1 hora e só pode ser usado uma vez. Peça outro para
          criar sua nova senha.
        </Typography>
        <Button
          component={RouterLink}
          to="/esqueci-senha"
          variant="contained"
          size="large"
          fullWidth
          sx={{ mt: 3 }}
        >
          Pedir novo link
        </Button>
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
          Nova senha
        </Typography>
        <Typography sx={{ color: 'text.secondary', mt: 1 }}>
          Escolha a senha que você vai usar para entrar no Nexo.
        </Typography>
        <Box
          component="form"
          noValidate
          onSubmit={handleSubmit}
          sx={{ display: 'grid', gap: 2, mt: 3 }}
        >
          <Box>
            <TextField
              id="new-password"
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              autoFocus
              fullWidth
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                setErrors((current) => ({ ...current, password: undefined }))
              }}
              error={Boolean(errors.password)}
              helperText={errors.password ?? 'Use 8 caracteres ou mais.'}
            />
            <PasswordStrength password={password} />
          </Box>
          <TextField
            id="confirm-password"
            label="Repita a senha"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => {
              setConfirm(event.target.value)
              setErrors((current) => ({ ...current, confirm: undefined }))
            }}
            error={Boolean(errors.confirm)}
            helperText={errors.confirm}
          />
          {formError && <Alert severity="error">{formError}</Alert>}
          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={submitting}
          >
            {submitting ? 'Salvando…' : 'Salvar e entrar'}
          </Button>
        </Box>
      </Box>
    </CardLayout>
  )
}
