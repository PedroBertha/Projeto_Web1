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
  const email = values.email.trim()

  const nameError = validateName(values.name)
  const usernameError = validateUsername(values.username)

  if (nameError) errors.name = nameError

  if (usernameError) errors.username = usernameError

  if (!email) errors.email = 'Informe seu e-mail.'
  else if (!isValidEmail(email)) errors.email = 'Informe um e-mail válido.'

  const password = validateNewPassword(values.password)

  if (password) errors.password = password

  return errors
}

// Regra da senha nova (cadastro, nova senha e troca): de 8 a 128 caracteres.
export function validateNewPassword(password: string): string | undefined {
  if (password.length < 8) return 'Use pelo menos 8 caracteres.'

  if (password.length > 128) return 'Use no máximo 128 caracteres.'

  return undefined
}

// Nome e usuário do perfil seguem as mesmas regras do cadastro.
export function validateName(name: string): string | undefined {
  const trimmed = name.trim()

  if (trimmed.length < 2) return 'Informe seu nome.'

  if (trimmed.length > 100) return 'Use no máximo 100 caracteres.'

  return undefined
}

export function validateUsername(username: string): string | undefined {
  const normalized = username.trim().toLowerCase()

  if (!normalized) return 'Escolha um nome de usuário.'

  if (!USERNAME_PATTERN.test(normalized))
    return 'De 3 a 30 caracteres: letras, números, "_" e ".".'

  return undefined
}

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email) && email.length <= 254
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
