import { apiFetch } from '@/api/client'
import type { AuthenticatedSession } from '@/types/auth'

export interface MessageResponse {
  message: string
}

export function login(identifier: string, password: string) {
  return apiFetch<AuthenticatedSession>('/auth/login', {
    method: 'POST',
    body: { identifier, password },
    auth: false,
  })
}

export function requestPasswordReset(email: string) {
  return apiFetch<MessageResponse>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
    auth: false,
  })
}

export function confirmPasswordReset(token: string, password: string) {
  return apiFetch<MessageResponse>('/auth/reset-password', {
    method: 'POST',
    body: { token, password },
    auth: false,
  })
}
