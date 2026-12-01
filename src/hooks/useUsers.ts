import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePagedList } from '@/hooks/usePagedList'
import { useInfiniteList } from '@/hooks/useInfiniteList'
import { notify } from '@/lib/notify'
import { createUser, deleteUser, getUserById, listUsers, updateUser } from '@/api/users'
import { getUserErrorMessage } from '@/pages/users/user-error-messages'
import type { UserRole } from '@/types/auth'
import type { CreateUserInput, UpdateUserInput } from '@/types/entities'

export function usePagedUsersList(filters: { search?: string; role?: UserRole }) {
  return usePagedList({
    queryKey: ['users', 'list'],
    filtersKey: JSON.stringify(filters),
    fetchPage: (pagination) => listUsers({ ...filters, ...pagination }),
  })
}

export function useInfiniteUsersList(filters: { search?: string; role?: UserRole }) {
  return useInfiniteList({
    queryKey: ['users', 'list', 'infinite', filters],
    fetchPage: ({ page, limit }) => listUsers({ ...filters, page, limit }),
  })
}

export function useUser(id: string | null) {
  return useQuery({
    queryKey: ['users', 'detail', id],
    queryFn: () => getUserById(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateUserInput) => createUser(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['researchers'] })
      notify.success('Usuario creado', { description: created.username })
    },
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserInput }) => updateUser(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['researchers'] })
      notify.success('Usuario actualizado')
    },
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['researchers'] })
      notify.success('Usuario eliminado')
    },
    onError: (error) => { if (!(error instanceof ConfirmationCancelledError)) notify.error(getUserErrorMessage(error)) },
  })
}
