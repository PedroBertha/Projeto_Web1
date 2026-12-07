import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import {
  passwordStrength,
  STRENGTH_LABELS,
} from '../sections/register/registerValidation'

// Barrinhas de força embaixo do campo de senha nova (cadastro, nova senha e
// troca de senha). Só orienta: quem decide o mínimo é a validação.
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null

  const strength = passwordStrength(password)

  return (
    <Box sx={{ mt: 1, textAlign: 'left' }} aria-live="polite">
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
  )
}
