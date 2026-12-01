import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePagedList } from '@/hooks/usePagedList'
import { useInfiniteList } from '@/hooks/useInfiniteList'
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

export function usePagedInstitutionsList(filters: { search?: string; type?: InstitutionType }) {
  return usePagedList({
    queryKey: ['institutions', 'list'],
    filtersKey: JSON.stringify(filters),
    fetchPage: (pagination) => listInstitutions({ ...filters, ...pagination }),
  })
}

export function useInfiniteInstitutionsList(filters: { search?: string; type?: InstitutionType }) {
  return useInfiniteList({
    queryKey: ['institutions', 'list', 'infinite', filters],
    fetchPage: ({ page, limit }) => listInstitutions({ ...filters, page, limit }),
  })
}

export function useInstitutionsList(params: { page: number; limit: number; type?: InstitutionType; search?: string }) {
  return useQuery({
    queryKey: ['institutions', 'list', params.page, params.limit, params.type ?? null, params.search ?? null],
    queryFn: () => listInstitutions(params),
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
