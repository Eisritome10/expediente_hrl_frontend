import { useMutation } from '@tanstack/react-query'
import { confirmPasswordReset, requestPasswordReset } from '@/api/auth'

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (email: string) => requestPasswordReset(email),
  })
}

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      confirmPasswordReset(token, password),
  })
}
