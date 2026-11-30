import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notify } from '@/lib/notify'
import {
  createInstitution,
  createInstitutionFaculty,
  deleteInstitution,
  deleteInstitutionFaculty,
  getInstitutionById,
  listInstitutionFaculties,
  listInstitutions,
  updateInstitution,
  updateInstitutionFaculty,
} from '@/api/institutions'
import { getInstitutionErrorMessage } from '@/pages/institutions/institution-error-messages'
import type {
  CreateInstitutionFacultyInput,
  CreateInstitutionInput,
  InstitutionType,
  UpdateInstitutionInput,
} from '@/types/entities'

export function useInstitutionsList(params: { page: number; limit: number; type?: InstitutionType }, fetchAll = false) {
  return useQuery({
    queryKey: ['institutions', 'list', params.page, params.limit, params.type ?? null, fetchAll],
    queryFn: async () => {
      const first = await listInstitutions(params)
      if (!fetchAll) return first
      const data = [...first.data]
      for (let page = 2; data.length < first.meta.total; page++) {
        const next = await listInstitutions({ ...params, page })
        if (!next.data.length) break
        data.push(...next.data)
      }
      return { ...first, data }
    },
    placeholderData: (previous) => previous,
  })
}

export function useInstitution(id: string | null) {
  return useQuery({
    queryKey: ['institutions', 'detail', id],
    queryFn: () => getInstitutionById(id as string),
    enabled: Boolean(id),
  })
}

export function useCreateInstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateInstitutionInput) => createInstitution(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['institutions'] })
      notify.success('Institución creada', { description: created.name })
    },
  })
}

export function useUpdateInstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateInstitutionInput }) =>
      updateInstitution(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['institutions'] })
      notify.success('Institución actualizada')
    },
  })
}

export function useDeleteInstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteInstitution(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['institutions'] })
      notify.success('Institución eliminada')
    },
    onError: (error) => { if (!(error instanceof ConfirmationCancelledError)) notify.error(getInstitutionErrorMessage(error)) },
  })
}

/** Facultades de una universidad (cada universidad tiene las suyas). */
export function useInstitutionFaculties(institutionId: string | null, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ['institutions', 'faculties', institutionId],
    queryFn: () => listInstitutionFaculties(institutionId as string),
    enabled: Boolean(institutionId) && (options.enabled ?? true),
  })
}

export function useCreateInstitutionFaculty() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ institutionId, payload }: { institutionId: string; payload: CreateInstitutionFacultyInput }) =>
      createInstitutionFaculty(institutionId, payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['institutions', 'faculties'] })
      notify.success('Facultad agregada', { description: created.name })
    },
  })
}

export function useUpdateInstitutionFaculty() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ institutionId, facultyId, payload }: {
      institutionId: string; facultyId: string; payload: CreateInstitutionFacultyInput
    }) => updateInstitutionFaculty(institutionId, facultyId, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['institutions', 'faculties'] })
      notify.success('Facultad actualizada', { description: updated.name })
    },
  })
}

export function useDeleteInstitutionFaculty() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ institutionId, facultyId }: { institutionId: string; facultyId: string }) =>
      deleteInstitutionFaculty(institutionId, facultyId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['institutions', 'faculties'] })
      notify.success('Facultad eliminada')
    },
    onError: (error) => { if (!(error instanceof ConfirmationCancelledError)) notify.error(getInstitutionErrorMessage(error)) },
  })
}
