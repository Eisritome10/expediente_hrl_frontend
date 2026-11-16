import { useMutation, useQuery } from '@tanstack/react-query'
import {
  changeOwnPassword,
  confirmEmailChange,
  forceChangeOwnPassword,
  getOwnProfile,
  requestEmailChange,
} from '@/api/auth'
import { useAuth } from '@/hooks/useAuth'

/** Cuenta propia (`GET /auth/profile`). */
export function useOwnProfile() {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: ['auth', 'profile'],
    queryFn: () => getOwnProfile(),
    enabled: isAuthenticated,
  })
}

export function useChangeOwnPassword() {
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      changeOwnPassword(currentPassword, newPassword),
  })
}

export function useForceChangeOwnPassword() {
  return useMutation({
    mutationFn: (newPassword: string) => forceChangeOwnPassword(newPassword),
  })
}

export function useRequestEmailChange() {
  return useMutation({
    mutationFn: (email: string) => requestEmailChange(email),
  })
}

export function useConfirmEmailChange() {
  return useMutation({
    mutationFn: (token: string) => confirmEmailChange(token),
  })
}
