import { ENDPOINTS_BACKEND } from '../paths'
import type { User } from './auth'
import { apiRequest } from './client'

export interface ProfileInput {
  name?: string
  username?: string
  // null remove a foto.
  avatarUrl?: string | null
}

export function updateMyProfile(input: ProfileInput) {
  return apiRequest<{ user: User }>(ENDPOINTS_BACKEND.users.me(), {
    method: 'PATCH',
    body: input,
  })
}

export function changeMyPassword(input: {
  currentPassword: string
  newPassword: string
}) {
  return apiRequest<void>(ENDPOINTS_BACKEND.users.myPassword(), {
    method: 'PATCH',
    body: input,
  })
}
