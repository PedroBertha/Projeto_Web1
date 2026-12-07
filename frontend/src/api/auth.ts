import { ENDPOINTS_BACKEND } from '../paths'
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
export const GOOGLE_LOGIN_URL = ENDPOINTS_BACKEND.auth.google()

export function login(input: LoginInput) {
  return apiRequest<{ user: User }>(ENDPOINTS_BACKEND.auth.login(), {
    method: 'POST',
    body: input,
  })
}

export function resendConfirmation(email: string) {
  return apiRequest<{ message: string }>(
    ENDPOINTS_BACKEND.auth.resendConfirmation(),
    {
      method: 'POST',
      body: { email },
    },
  )
}

export function logout() {
  return apiRequest<void>(ENDPOINTS_BACKEND.auth.logout(), { method: 'POST' })
}

export interface RegisterInput {
  name: string
  username: string
  email: string
  password: string
}

// Cria a conta sem abrir sessão: o acesso só vem depois de confirmar o e-mail.
export function register(input: RegisterInput) {
  return apiRequest<{ user: User; message: string }>(
    ENDPOINTS_BACKEND.auth.register(),
    {
      method: 'POST',
      body: input,
    },
  )
}

// Confirma o e-mail pelo token do link e já abre a sessão.
export function confirmEmail(token: string) {
  return apiRequest<{ user: User }>(ENDPOINTS_BACKEND.auth.confirmEmail(), {
    method: 'POST',
    body: { token },
  })
}

// Usuário da sessão atual; 401 (ApiError) quando ninguém está logado.
export function getCurrentUser() {
  return apiRequest<{ user: User }>(ENDPOINTS_BACKEND.auth.me())
}

// Pede o link de nova senha. A resposta é a mesma, exista ou não a conta.
export function forgotPassword(email: string) {
  return apiRequest<{ message: string }>(
    ENDPOINTS_BACKEND.auth.forgotPassword(),
    {
      method: 'POST',
      body: { email },
    },
  )
}

// Grava a nova senha pelo token do link e já abre a sessão.
export function resetPassword(token: string, password: string) {
  return apiRequest<{ user: User }>(ENDPOINTS_BACKEND.auth.resetPassword(), {
    method: 'POST',
    body: { token, password },
  })
}
