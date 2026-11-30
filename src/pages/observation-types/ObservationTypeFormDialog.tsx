import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { FormInput, FormSelect, FormTextarea } from '@/components/shared/form'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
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
  const { control, handleSubmit } = useForm<{ name: string; description: string; committee: Committee | '' }>({ mode: 'onTouched', reValidateMode: 'onChange', defaultValues: { name: type?.name ?? '', description: type?.description ?? '', committee: type?.committee ?? committee ?? (committees.length === 1 ? committees[0] : '') } })
  const submit = async (values: { name: string; description: string; committee: Committee | '' }) => {
    if (!values.name.trim() || !values.description.trim() || !values.committee) return
    try { const result = await save.mutateAsync({ id: type?.id, name: values.name.trim(), description: values.description.trim(), committee: values.committee }); onSaved?.(result); onClose() }
    catch (err) { if (!(err instanceof ConfirmationCancelledError)) setError(err instanceof ApiError ? err.message : 'No se pudo guardar el tipo de observación.') }
  }
  return <FormDialog variant="sheet" title={type ? 'Editar tipo de observación' : 'Nuevo tipo de observación'} onClose={onClose}>
    <form data-slot="catalog-form" className="grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
      {(!committee || type) && <FormSelect name="committee" rules={{ validate: (value) => Boolean(value.trim()) || 'Selecciona el comité.' }} control={control} id="observation-type-committee" label="Comité" required options={[{ value: '', label: 'Selecciona el comité' }, ...committees.map((value) => ({ value, label: value }))]} />}
      <FormInput name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Ingresa el nombre.' }} control={control} id="observation-type-name" label="Nombre" required />
      <FormTextarea name="description" rules={{ validate: (value) => Boolean(value.trim()) || 'Ingresa la descripción.' }} control={control} id="observation-type-description" label="Descripción" required rows={3} />
      {error && <FormAlert>{error}</FormAlert>}
      <div data-slot="catalog-form-actions" className="flex flex-wrap justify-end gap-2"><Button data-form-dismiss variant="ghost" type="button" onClick={onClose}>Cancelar</Button><Button type="submit" loading={save.isPending}>Guardar</Button></div>
    </form>
  </FormDialog>
}
