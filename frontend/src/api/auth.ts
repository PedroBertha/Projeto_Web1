import { apiRequest } from './client'

export interface User {
  id: number
  name: string
  username: string
  email: string
  avatarUrl: string | null
  emailVerifiedAt: string | null
  hasPassword: boolean
  googleLinked: boolean
  createdAt: string
}

export interface LoginInput {
  // E-mail ou nome de usuário.
  login: string
  password: string
}

// Link aberto pelo navegador: o backend redireciona para o Google e, no
// retorno, para "/" ou para "/login?erro=<código>".
export const GOOGLE_LOGIN_URL = '/api/auth/google'

export function login(input: LoginInput) {
  return apiRequest<{ user: User }>('/api/auth/login', {
    method: 'POST',
    body: input,
  })
}

export function resendConfirmation(email: string) {
  return apiRequest<{ message: string }>('/api/auth/resend-confirmation', {
    method: 'POST',
    body: { email },
  })
}

export function logout() {
  return apiRequest<void>('/api/auth/logout', { method: 'POST' })
}

export interface RegisterInput {
  name: string
  username: string
  email: string
  password: string
}

// Cria a conta sem abrir sessão: o acesso só vem depois de confirmar o e-mail.
export function register(input: RegisterInput) {
  return apiRequest<{ user: User; message: string }>('/api/auth/register', {
    method: 'POST',
    body: input,
  })
}

// Confirma o e-mail pelo token do link e já abre a sessão.
export function confirmEmail(token: string) {
  return apiRequest<{ user: User }>('/api/auth/confirm-email', {
    method: 'POST',
    body: { token },
  })
}

// Usuário da sessão atual; 401 (ApiError) quando ninguém está logado.
export function getCurrentUser() {
  return apiRequest<{ user: User }>('/api/auth/me')
}
