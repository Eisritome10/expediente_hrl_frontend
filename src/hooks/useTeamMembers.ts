import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'
import { createTeamMember, deleteTeamMember, listTeamMembers, updateTeamMember } from '@/api/team-members'
import { getTeamMemberErrorMessage } from '@/pages/team-members/team-member-error-messages'
import type { CreateTeamMemberInput, UpdateTeamMemberInput } from '@/types/entities'

export function useTeamMembersList() {
  return useQuery({
    queryKey: ['team-members', 'list'],
    queryFn: listTeamMembers,
  })
}

export function useCreateTeamMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTeamMemberInput) => createTeamMember(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['team-members'] })
      notify.success('Integrante creado', { description: created.name })
    },
  })
}

export function useUpdateTeamMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTeamMemberInput }) => updateTeamMember(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-members'] })
      notify.success('Integrante actualizado')
    },
  })
}

export function usePatchTeamMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTeamMemberInput }) => updateTeamMember(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-members'] })
    },
    onError: (error) => {
      if (!(error instanceof ConfirmationCancelledError)) notify.error(getTeamMemberErrorMessage(error))
    },
  })
}

export function useDeleteTeamMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteTeamMember(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-members'] })
      notify.success('Integrante eliminado')
    },
    onError: (error) => {
      if (!(error instanceof ConfirmationCancelledError)) notify.error(getTeamMemberErrorMessage(error))
    },
  })
}
