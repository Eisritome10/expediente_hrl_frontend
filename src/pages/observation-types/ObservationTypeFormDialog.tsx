import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { FormInput, FormSelect, FormTextarea } from '@/components/shared/form'
import { FormAlert } from '@/components/shared/FormAlert'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { useSaveObservationType } from '@/hooks/useObservationTypes'
import { useAuth } from '@/hooks/useAuth'
import type { Committee, ObservationType } from '@/types/entities'
import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'

export function ObservationTypeFormDialog({ type, committee, onClose, onSaved }: { type?: ObservationType | null; committee?: Committee; onClose: () => void; onSaved?: (type: ObservationType) => void }) {
  const save = useSaveObservationType()
  const { user } = useAuth()
  const roles = user?.roles ?? (user?.role ? [user.role] : [])
  const committees = (['CIC', 'CIEI'] as const).filter((item) => roles.includes('SUPERADMIN') || roles.includes(item))
  const [error, setError] = useState('')
  const { control, handleSubmit, setError: setFieldError } = useForm<{ name: string; description: string; committee: Committee | '' }>({ defaultValues: { name: type?.name ?? '', description: type?.description ?? '', committee: type?.committee ?? committee ?? (committees.length === 1 ? committees[0] : '') } })
  const submit = async (values: { name: string; description: string; committee: Committee | '' }) => {
    if (!values.name.trim()) setFieldError('name', { message: 'Ingresa el nombre.' })
    if (!values.description.trim()) setFieldError('description', { message: 'Ingresa la descripción.' })
    if (!values.committee) setFieldError('committee', { message: 'Selecciona el comité.' })
    if (!values.name.trim() || !values.description.trim() || !values.committee) return
    try { const result = await save.mutateAsync({ id: type?.id, name: values.name.trim(), description: values.description.trim(), ...(type ? {} : { committee: values.committee }) }); onSaved?.(result); onClose() }
    catch (err) { if (!(err instanceof ConfirmationCancelledError)) setError(err instanceof ApiError ? err.message : 'No se pudo guardar el tipo de observación.') }
  }
  return <Dialog title={type ? 'Editar tipo de observación' : 'Nuevo tipo de observación'} onClose={onClose}>
    <SharedDialogBody onClose={onClose}><form onSubmit={handleSubmit(submit)} noValidate><Stack gap={4}>
      {!type && !committee && <FormSelect name="committee" control={control} id="observation-type-committee" label="Comité" required options={[{ value: '', label: 'Selecciona el comité' }, ...committees.map((value) => ({ value, label: value }))]} />}
      <FormInput name="name" control={control} id="observation-type-name" label="Nombre" required />
      <FormTextarea name="description" control={control} id="observation-type-description" label="Descripción" required rows={3} />
      {error && <FormAlert>{error}</FormAlert>}
      <Stack direction="row" justify="end" gap={2}><Button tone="ghost" type="button" onClick={onClose}>Cancelar</Button><Button type="submit" loading={save.isPending}>Guardar</Button></Stack>
    </Stack></form></SharedDialogBody>
  </Dialog>
}
