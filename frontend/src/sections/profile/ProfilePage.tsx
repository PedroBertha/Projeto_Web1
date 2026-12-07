import LogoutOutlined from '@mui/icons-material/LogoutOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import Snackbar from '@mui/material/Snackbar'
import { useColorScheme } from '@mui/material/styles'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { forgotPassword, logout } from '../../api/auth'
import { ApiError } from '../../api/client'
import { updateMyProfile, type ProfileInput } from '../../api/users'
import { GoogleIcon } from '../../components/GoogleIcon'
import { UserAvatar } from '../../components/UserAvatar'
import { useSession } from '../../session/SessionContext'
import { validateName, validateUsername } from '../register/registerValidation'
import { AvatarDialog } from './AvatarDialog'
import { ChangePasswordDialog } from './ChangePasswordDialog'

const errorMessage = (caught: unknown) =>
  caught instanceof ApiError ? caught.message : 'Ocorreu um erro inesperado.'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={title}
      sx={{ p: { xs: 2.5, sm: 3 }, borderRadius: 3 }}
    >
      <Typography variant="h6" component="h2" sx={{ fontSize: 16 }}>
        {title}
      </Typography>
      {children}
    </Paper>
  )
}

interface ProfileErrors {
  name?: string
  username?: string
}

// Dados da conta: nome, usuário e foto. O e-mail é só exibido, porque a API
// não troca o e-mail.
function AccountCard({ onSaved }: { onSaved: (message: string) => void }) {
  const { user, setUser } = useSession()
  const [name, setName] = useState(user.name)
  const [username, setUsername] = useState(user.username)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [avatarSaving, setAvatarSaving] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)

  const changes: ProfileInput = {}

  if (name.trim() !== user.name) changes.name = name.trim()

  if (username.trim().toLowerCase() !== user.username)
    changes.username = username.trim().toLowerCase()

  const dirty = Object.keys(changes).length > 0

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: ProfileErrors = {}
    const nameError = validateName(name)
    const usernameError = validateUsername(username)

    if (nameError) found.name = nameError

    if (usernameError) found.username = usernameError

    setErrors(found)
    setFormError(null)

    if (found.name || found.username || !dirty) return

    setSaving(true)

    try {
      const { user: updated } = await updateMyProfile(changes)
      setUser(updated)
      setName(updated.name)
      setUsername(updated.username)
      onSaved('Perfil atualizado.')
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        caught.code === 'USERNAME_ALREADY_TAKEN'
      ) {
        setErrors({ username: 'Este nome de usuário já está em uso.' })
      } else {
        setFormError(errorMessage(caught))
      }
    } finally {
      setSaving(false)
    }
  }

  async function saveAvatar(avatarUrl: string | null) {
    setAvatarSaving(true)
    setAvatarError(null)

    try {
      const { user: updated } = await updateMyProfile({ avatarUrl })
      setUser(updated)
      setAvatarOpen(false)
      onSaved(avatarUrl ? 'Foto atualizada.' : 'Foto removida.')
    } catch (caught) {
      setAvatarError(errorMessage(caught))
    } finally {
      setAvatarSaving(false)
    }
  }

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label="Dados da conta"
      sx={{ p: { xs: 2.5, sm: 3 }, borderRadius: 3 }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <UserAvatar person={user} size={64} tooltip={false} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="h5" component="p" noWrap>
            {user.name}
          </Typography>
          <Typography sx={{ color: 'text.secondary' }} noWrap>
            @{user.username}
          </Typography>
        </Box>
        <Button
          variant="outlined"
          color="inherit"
          size="small"
          sx={{ borderColor: 'divider' }}
          onClick={() => {
            setAvatarError(null)
            setAvatarOpen(true)
          }}
        >
          Trocar foto
        </Button>
      </Box>

      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        sx={{ display: 'grid', gap: 2, mt: 3 }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 2,
          }}
        >
          <TextField
            id="name"
            label="Nome"
            autoComplete="name"
            value={name}
            disabled={saving}
            onChange={(event) => {
              setName(event.target.value)
              setErrors((current) => ({ ...current, name: undefined }))
            }}
            error={Boolean(errors.name)}
            helperText={errors.name}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
          <TextField
            id="username"
            label="Usuário"
            autoComplete="username"
            value={username}
            disabled={saving}
            onChange={(event) => {
              setUsername(event.target.value)
              setErrors((current) => ({ ...current, username: undefined }))
            }}
            error={Boolean(errors.username)}
            helperText={errors.username}
            slotProps={{
              htmlInput: {
                autoCapitalize: 'none',
                spellCheck: false,
                maxLength: 30,
              },
              input: {
                startAdornment: (
                  <InputAdornment position="start">@</InputAdornment>
                ),
              },
            }}
          />
        </Box>
        <TextField
          id="email"
          label="E-mail"
          value={user.email}
          helperText="O e-mail da conta não pode ser trocado."
          slotProps={{
            htmlInput: { readOnly: true },
            input: user.googleLinked
              ? {
                  endAdornment: (
                    <InputAdornment position="end">
                      <Chip
                        size="small"
                        icon={<GoogleIcon />}
                        label="Google conectado"
                        sx={{
                          bgcolor: 'nexo.primarySoft',
                          color: 'primary.main',
                          fontWeight: 600,
                        }}
                      />
                    </InputAdornment>
                  ),
                }
              : undefined,
          }}
        />
        {formError && <Alert severity="error">{formError}</Alert>}
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button type="submit" variant="contained" disabled={saving || !dirty}>
            {saving ? 'Salvando…' : 'Salvar alterações'}
          </Button>
          {dirty && !saving && (
            <Button
              color="inherit"
              onClick={() => {
                setName(user.name)
                setUsername(user.username)
                setErrors({})
                setFormError(null)
              }}
            >
              Descartar
            </Button>
          )}
        </Box>
      </Box>

      <AvatarDialog
        open={avatarOpen}
        user={user}
        saving={avatarSaving}
        error={avatarError}
        onClose={() => setAvatarOpen(false)}
        onSave={(avatarUrl) => void saveAvatar(avatarUrl)}
      />
    </Paper>
  )
}

function AppearanceCard() {
  const { mode, setMode } = useColorScheme()

  return (
    <Section title="Aparência">
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        value={mode ?? 'system'}
        onChange={(_event, value: 'light' | 'dark' | 'system' | null) => {
          if (value) setMode(value)
        }}
        aria-label="Tema"
        sx={{
          mt: 1.5,
          '& .MuiToggleButton-root.Mui-selected': {
            bgcolor: 'nexo.primarySoft',
            color: 'primary.main',
          },
        }}
      >
        <ToggleButton value="light">Claro</ToggleButton>
        <ToggleButton value="dark">Escuro</ToggleButton>
        <ToggleButton value="system">Do sistema</ToggleButton>
      </ToggleButtonGroup>
    </Section>
  )
}

// Com senha: troca pedindo a atual. Conta criada pelo Google, sem senha:
// manda o link de "esqueci a senha" para o e-mail da conta.
function PasswordCard({ onSaved }: { onSaved: (message: string) => void }) {
  const { user } = useSession()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [linkSent, setLinkSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function sendLink() {
    setSending(true)
    setError(null)

    try {
      await forgotPassword(user.email)
      setLinkSent(true)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSending(false)
    }
  }

  if (!user.hasPassword) {
    return (
      <Section title="Senha">
        <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 0.75 }}>
          Você entra com o Google. Para entrar também com e-mail e senha,
          enviamos um link para criar a senha.
        </Typography>
        {linkSent ? (
          <Alert severity="success" sx={{ mt: 2 }}>
            Link enviado para {user.email}. Ele vale por 1 hora.
          </Alert>
        ) : (
          <Button
            variant="outlined"
            color="inherit"
            size="small"
            sx={{ mt: 2, borderColor: 'divider' }}
            disabled={sending}
            onClick={() => void sendLink()}
          >
            {sending ? 'Enviando…' : 'Criar senha'}
          </Button>
        )}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </Section>
    )
  }

  return (
    <Section title="Senha">
      <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 0.75 }}>
        Troque a senha que você usa para entrar.
      </Typography>
      <Button
        variant="outlined"
        color="inherit"
        size="small"
        sx={{ mt: 2, borderColor: 'divider' }}
        onClick={() => setDialogOpen(true)}
      >
        Trocar senha
      </Button>
      <ChangePasswordDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onChanged={() => {
          setDialogOpen(false)
          onSaved('Senha trocada.')
        }}
      />
    </Section>
  )
}

function LogoutCard() {
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState(false)

  async function handleLogout() {
    setLeaving(true)

    try {
      await logout()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2.5, sm: 3 },
        borderRadius: 3,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Typography sx={{ flex: 1 }}>Sair desta conta</Typography>
      <Button
        variant="outlined"
        color="inherit"
        size="small"
        startIcon={<LogoutOutlined />}
        sx={{ borderColor: 'divider' }}
        disabled={leaving}
        onClick={() => void handleLogout()}
      >
        Sair
      </Button>
    </Paper>
  )
}

export function ProfilePage() {
  const [notice, setNotice] = useState<string | null>(null)

  return (
    <Box
      component="main"
      sx={{
        px: { xs: 2, sm: 4 },
        py: { xs: 3, sm: 5 },
        maxWidth: 1120,
        width: '100%',
        mx: 'auto',
      }}
    >
      <Typography variant="h2" component="h1">
        Perfil
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.75, mb: 3 }}>
        Seus dados valem para todos os projetos.
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.3fr 1fr' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        <AccountCard onSaved={setNotice} />
        <Box sx={{ display: 'grid', gap: 2 }}>
          <AppearanceCard />
          <PasswordCard onSaved={setNotice} />
          <LogoutCard />
        </Box>
      </Box>

      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        onClose={() => setNotice(null)}
        message={notice}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Box>
  )
}
