import { apiFetch } from '@/api/client'
import type { AuthenticatedSession, OwnProfile } from '@/types/auth'

export interface MessageResponse {
  message: string
}

export interface ConfirmEmailChangeResponse {
  message: string
  passwordReset: boolean
}

export function login(email: string, password: string) {
  return apiFetch<AuthenticatedSession>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  })
}

export function getOwnProfile() {
  return apiFetch<OwnProfile>('/auth/profile')
}

export function changeOwnPassword(currentPassword: string, newPassword: string) {
  return apiFetch<MessageResponse>('/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  })
}

export function forceChangeOwnPassword(newPassword: string) {
  return apiFetch<MessageResponse>('/auth/force-change-password', {
    method: 'POST',
    body: { newPassword },
  })
}

export function requestEmailChange(email: string) {
  return apiFetch<MessageResponse>('/auth/request-email-change', {
    method: 'POST',
    body: { newEmail: email },
  })
}

export function confirmEmailChange(token: string) {
  return apiFetch<ConfirmEmailChangeResponse>('/auth/confirm-email-change', {
    method: 'POST',
    body: { token },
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
