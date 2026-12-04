import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import { GOOGLE_LOGIN_URL, register } from '../../api/auth'
import { ApiError } from '../../api/client'
import { GoogleIcon } from '../../components/GoogleIcon'
import { AuthLayout } from '../auth/AuthLayout'
import { useGoogleLogin } from '../auth/useGoogleLogin'
import {
  passwordStrength,
  STRENGTH_LABELS,
  validateRegister,
  type RegisterErrors,
  type RegisterValues,
} from './registerValidation'

const EMPTY: RegisterValues = {
  name: '',
  username: '',
  email: '',
  password: '',
}

export function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  // Vindo da página de um convite: o e-mail do convite já vem preenchido.
  const invite = location.state as {
    email?: string
    projectName?: string
  } | null
  const google = useGoogleLogin()
  const [values, setValues] = useState(() => ({
    ...EMPTY,
    email: invite?.email ?? '',
  }))
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const strength = passwordStrength(values.password)

  function field(name: keyof RegisterValues) {
    return {
      id: name,
      value: values[name],
      error: Boolean(errors[name]),
      helperText: errors[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        setValues((current) => ({ ...current, [name]: event.target.value }))

        if (errors[name])
          setErrors((current) => ({ ...current, [name]: undefined }))
      },
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validateRegister(values)
    setErrors(found)
    setFormError(null)

    if (Object.values(found).some(Boolean)) return

    const email = values.email.trim().toLowerCase()
    setSubmitting(true)

    try {
      await register({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        email,
        password: values.password,
      })
      navigate('/verifique-seu-email', { state: { email } })
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === 'EMAIL_ALREADY_REGISTERED'
      ) {
        setErrors({ email: 'Já existe uma conta com este e-mail.' })
      } else if (
        error instanceof ApiError &&
        error.code === 'USERNAME_ALREADY_TAKEN'
      ) {
        setErrors({ username: 'Este nome de usuário já está em uso.' })
      } else {
        setFormError(
          error instanceof ApiError
            ? error.message
            : 'Ocorreu um erro inesperado.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      headline="Sua conta serve para todos os projetos."
      description="Crie projetos seus ou entre nos de outras pessoas por convite."
    >
      <Typography variant="h3" component="h1">
        Criar conta
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.75, mb: 3 }}>
        Leva menos de um minuto.
      </Typography>
      {invite?.projectName && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Crie a conta com {invite.email} para entrar em “{invite.projectName}”.
          Depois de confirmar o e-mail, o convite aparece na sua lista de
          projetos.
        </Alert>
      )}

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
        {google.checking ? 'Abrindo o Google…' : 'Continuar com Google'}
      </Button>
      {google.error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {google.error}
        </Alert>
      )}

      <Divider sx={{ my: 2.5, color: 'text.secondary', fontSize: 13 }}>
        ou preencha
      </Divider>

      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        sx={{ display: 'grid', gap: 2 }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 2,
          }}
        >
          <TextField
            label="Nome"
            autoComplete="name"
            autoFocus
            {...field('name')}
          />
          <TextField
            label="Usuário"
            autoComplete="username"
            slotProps={{
              htmlInput: { autoCapitalize: 'none', spellCheck: false },
            }}
            {...field('username')}
          />
        </Box>
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          {...field('email')}
        />
        <Box>
          <TextField
            label="Senha"
            type="password"
            autoComplete="new-password"
            {...field('password')}
            helperText={errors.password ?? 'Use 8 caracteres ou mais.'}
          />
          {values.password && (
            <Box sx={{ mt: 1 }} aria-live="polite">
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                {[1, 2, 3, 4].map((step) => (
                  <Box
                    key={step}
                    sx={{
                      flex: 1,
                      height: 4,
                      borderRadius: 4,
                      bgcolor: step <= strength ? 'primary.main' : 'divider',
                    }}
                  />
                ))}
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Senha {STRENGTH_LABELS[strength].toLowerCase()}
              </Typography>
            </Box>
          )}
        </Box>

        {formError && <Alert severity="error">{formError}</Alert>}

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={submitting}
        >
          {submitting ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </Box>

      <Typography sx={{ color: 'text.secondary', textAlign: 'center', mt: 3 }}>
        Já tem conta?{' '}
        <Link component={RouterLink} to="/login">
          Entrar
        </Link>
      </Typography>
    </AuthLayout>
  )
}
