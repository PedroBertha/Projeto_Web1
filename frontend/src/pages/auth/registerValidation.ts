// Mesmas regras do backend (auth.schemas.ts), para o erro aparecer no campo
// antes de enviar.
export interface RegisterValues {
  name: string
  username: string
  email: string
  password: string
}

export type RegisterErrors = Partial<Record<keyof RegisterValues, string>>

const USERNAME_PATTERN = /^[a-z0-9_.]{3,30}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateRegister(values: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {}
  const name = values.name.trim()
  const username = values.username.trim().toLowerCase()
  const email = values.email.trim()

  if (name.length < 2) errors.name = 'Informe seu nome.'
  else if (name.length > 100) errors.name = 'Use no máximo 100 caracteres.'

  if (!username) errors.username = 'Escolha um nome de usuário.'
  else if (!USERNAME_PATTERN.test(username))
    errors.username = 'De 3 a 30 caracteres: letras, números, "_" e ".".'

  if (!email) errors.email = 'Informe seu e-mail.'
  else if (!EMAIL_PATTERN.test(email) || email.length > 254)
    errors.email = 'Informe um e-mail válido.'

  if (values.password.length < 8)
    errors.password = 'Use pelo menos 8 caracteres.'
  else if (values.password.length > 128)
    errors.password = 'Use no máximo 128 caracteres.'

  return errors
}

// Força da senha de 0 a 4, só para orientar quem está digitando.
export function passwordStrength(password: string): number {
  if (!password) return 0

  let score = 0

  if (password.length >= 8) score++

  if (password.length >= 12) score++

  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++

  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++

  return Math.max(1, score)
}

export const STRENGTH_LABELS = ['', 'Fraca', 'Razoável', 'Boa', 'Forte']
