import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { changeOwnPassword, confirmEmailChange, getOwnProfile, requestEmailChange } from '@/api/auth'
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
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      changeOwnPassword(currentPassword, newPassword),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'profile'] })
    },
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
