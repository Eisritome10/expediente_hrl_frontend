import { Button, Grid, Stack, cx } from '@hrl/core-ui'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FormInput, FormTextarea } from '@/components/shared/form'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import { useSaveObservationType } from '@/hooks/useObservationTypes'
import { useAuth } from '@/hooks/useAuth'
import type { Committee, CreateObservationTypeInput, ObservationType } from '@/types/entities'
import { ConfirmationCancelledError } from '@/lib/operation-confirmation'
import { ApiError } from '@/types/common'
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
    <Grid as="form" columns={1} gap={4} data-slot="catalog-form" className="ex-admin__form ex-admin__touch ex-admin__observation-form" onSubmit={handleSubmit(submit)} {...{ noValidate: true }}>
      {readOnly && <p role="status" className="ex-admin__readonly">Este tipo de observación es de solo lectura.</p>}
      <Grid as="fieldset" columns={1} gap={4} {...{ disabled: readOnly || save.isPending }} className="ex-admin__fieldset">
        <Controller name="committees" control={control}
          rules={{ validate: validateCommittees }}
          render={({ field, fieldState }) => <fieldset className="ex-admin__fieldset" aria-invalid={fieldState.invalid} aria-describedby={fieldState.error ? 'observation-type-committees-error' : undefined}>
            <legend className="ex-admin__committee-legend">Comités <span aria-hidden="true">*</span></legend>
            <Stack direction="row" wrap gap={2}>
              {displayedCommittees.map((item, index) => <Stack as="label" direction="row" align="center" gap={2} key={item}
                className={cx('ex-admin__committee', `ex-admin__committee--${item}`)}>
                {/* hrl-nativo: necesita name, ref, onBlur y atributos aria de react-hook-form. */}
                <input className="ex-admin__committee-checkbox" type="checkbox" name={field.name} ref={index === 0 ? field.ref : undefined}
                  disabled={!committees.includes(item)}
                  checked={committees.includes(item) ? field.value.includes(item) : Boolean(type?.committees.includes(item))} onBlur={field.onBlur} aria-invalid={fieldState.invalid}
                  aria-describedby={[!committees.includes(item) ? `observation-type-${item}-help` : '', fieldState.error ? 'observation-type-committees-error' : ''].filter(Boolean).join(' ') || undefined}
                  onChange={(event) => field.onChange(normalizeCommittees(event.target.checked ? [...field.value, item] : field.value.filter((value) => value !== item)))} />
                {item}
                {!committees.includes(item) && <span id={`observation-type-${item}-help`} className="ex-admin__small">No tienes acceso a este comité.</span>}
              </Stack>)}
            </Stack>
            {fieldState.error && <p id="observation-type-committees-error" role="alert" className="ex-admin__committee-error">{fieldState.error.message}</p>}
          </fieldset>} />
        <FormInput name="name" rules={{ validate: (value) => typeof value !== 'string' || !value.trim() ? 'Ingresa el nombre.' : !isReservedObservationTypeName(value) || 'El nombre «Otro» está reservado.' }} control={control} id="observation-type-name" label="Nombre" required />
        <FormTextarea name="description" rules={{ validate: (value) => (typeof value === 'string' && Boolean(value.trim())) || 'Ingresa la descripción.' }} control={control} id="observation-type-description" label="Descripción" required rows={3} />
      </Grid>
      {error && <FormAlert>{error}</FormAlert>}
      <Stack direction="row" wrap justify="end" gap={2} data-slot="catalog-form-actions" className="ex-admin__form-actions"><Button data-form-dismiss tone="plain" type="button" onClick={onClose}>{readOnly ? 'Cerrar' : 'Cancelar'}</Button>{!readOnly && <Button type="submit" loading={save.isPending} loadingText="Guardar">Guardar</Button>}</Stack>
    </Grid>
  </FormDialog>
}
