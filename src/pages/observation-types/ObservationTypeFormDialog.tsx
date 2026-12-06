import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { FormInput, FormTextarea } from '@/components/shared/form'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import { useSaveObservationType } from '@/hooks/useObservationTypes'
import { useAuth } from '@/hooks/useAuth'
import type { Committee, CreateObservationTypeInput, ObservationType } from '@/types/entities'
import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { allowedCommittees, canEditObservationType, isReservedObservationTypeName, mergeCommittees, normalizeCommittees } from './observation-type-access.ts'

export function ObservationTypeFormDialog({ type, committee, onClose, onSaved }: { type?: ObservationType | null; committee?: Committee; onClose: () => void; onSaved?: (type: ObservationType) => void }) {
  const save = useSaveObservationType()
  const { user } = useAuth()
  const roles = user?.roles ?? (user?.role ? [user.role] : [])
  const committees = allowedCommittees(roles)
  const readOnly = type ? !canEditObservationType(roles, type) : committees.length === 0
  const displayedCommittees = type ? allowedCommittees(['SUPERADMIN']) : committees
  const validateCommittees = (selected: Committee[]) => {
    try {
      mergeCommittees(roles, type?.committees ?? [], selected)
      return true
    } catch {
      return 'Selecciona al menos un comité.'
    }
  }
  const [error, setError] = useState('')
  const { control, handleSubmit } = useForm<CreateObservationTypeInput>({
    mode: 'onTouched', reValidateMode: 'onChange',
    defaultValues: { name: type?.name ?? '', description: type?.description ?? '',
      committees: normalizeCommittees(type?.committees ?? (committee ? committees.filter((item) => item === committee) : committees)) },
  })
  const submit = async (values: CreateObservationTypeInput) => {
    if (readOnly || !values.name.trim() || !values.description.trim()) return
    try {
      const payload = { name: values.name.trim(), description: values.description.trim(), committees: mergeCommittees(roles, type?.committees ?? [], values.committees) }
      const result = await save.mutateAsync(type ? { id: type.id, ...payload } : payload)
      onSaved?.(result)
      onClose()
    } catch (err) { if (!(err instanceof ConfirmationCancelledError)) setError(err instanceof ApiError ? err.message : 'No se pudo guardar el tipo de observación.') }
  }
  return <FormDialog variant="sheet" title={type ? 'Editar tipo de observación' : 'Nuevo tipo de observación'} onClose={onClose}>
    <form data-slot="catalog-form" className="grid gap-4 [&_button]:min-h-11 [&_input:not([type=checkbox])]:min-h-11" onSubmit={handleSubmit(submit)} noValidate>
      {readOnly && <p role="status" className="m-0 text-sm text-muted-foreground">Este tipo de observación es de solo lectura.</p>}
      <fieldset disabled={readOnly || save.isPending} className="grid min-w-0 gap-4">
        <Controller name="committees" control={control}
          rules={{ validate: validateCommittees }}
          render={({ field, fieldState }) => <fieldset aria-invalid={fieldState.invalid} aria-describedby={fieldState.error ? 'observation-type-committees-error' : undefined}>
            <legend className="mb-2 text-sm font-medium">Comités <span aria-hidden="true">*</span></legend>
            <div className="flex flex-wrap gap-2">
              {displayedCommittees.map((item, index) => <label key={item}
                className={`flex min-h-11 min-w-11 items-center gap-2 px-3 py-2 ${committees.includes(item) ? 'cursor-pointer' : 'cursor-not-allowed'} ${COMMITTEE_COLOR_CLASSES[item]}`}>
                <input type="checkbox" name={field.name} ref={index === 0 ? field.ref : undefined}
                  disabled={!committees.includes(item)}
                  checked={committees.includes(item) ? field.value.includes(item) : Boolean(type?.committees.includes(item))} onBlur={field.onBlur} aria-invalid={fieldState.invalid}
                  aria-describedby={[!committees.includes(item) ? `observation-type-${item}-help` : '', fieldState.error ? 'observation-type-committees-error' : ''].filter(Boolean).join(' ') || undefined}
                  onChange={(event) => field.onChange(normalizeCommittees(event.target.checked ? [...field.value, item] : field.value.filter((value) => value !== item)))} />
                {item}
                {!committees.includes(item) && <span id={`observation-type-${item}-help`} className="text-xs">No tienes acceso a este comité.</span>}
              </label>)}
            </div>
            {fieldState.error && <p id="observation-type-committees-error" role="alert" className="mt-2 text-sm text-danger-foreground">{fieldState.error.message}</p>}
          </fieldset>} />
        <FormInput name="name" rules={{ validate: (value) => typeof value !== 'string' || !value.trim() ? 'Ingresa el nombre.' : !isReservedObservationTypeName(value) || 'El nombre «Otro» está reservado.' }} control={control} id="observation-type-name" label="Nombre" required />
        <FormTextarea name="description" rules={{ validate: (value) => (typeof value === 'string' && Boolean(value.trim())) || 'Ingresa la descripción.' }} control={control} id="observation-type-description" label="Descripción" required rows={3} />
      </fieldset>
      {error && <FormAlert>{error}</FormAlert>}
      <div data-slot="catalog-form-actions" className="flex flex-wrap justify-end gap-2"><Button data-form-dismiss variant="ghost" type="button" onClick={onClose}>{readOnly ? 'Cerrar' : 'Cancelar'}</Button>{!readOnly && <Button type="submit" loading={save.isPending}>Guardar</Button>}</div>
    </form>
  </FormDialog>
}
