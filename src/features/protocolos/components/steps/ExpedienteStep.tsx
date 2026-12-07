import { useAuth } from '@/hooks/useAuth'
import { useContext } from 'react'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext } from 'react-hook-form'
import { Stack } from '@hrl/core-ui'
import { FormInput, FormTextarea, FormMultiCombobox } from '@/components/shared/form'
import type { ComboboxOption } from '@/components/shared/MultiCombobox'
import { useDestinationsList } from '@/hooks/useDestinations'
import { useInstitutionsList } from '@/hooks/useInstitutions'
import { DestinationFormDialog } from '@/pages/destinations/DestinationFormDialog'
import { normalizeAlnum, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import { LineasInvestigacionFields } from '@/features/protocolos/components/steps/LineasInvestigacionFields'

const CATALOG_LIMIT = 100

function formatExpedientNumber(value: string): string {
  const limpio = value.replace(/[^\d/]/g, '')
  const [entero = '', ...resto] = limpio.split('/')
  if (resto.length === 0) return entero.slice(0, 5)
  return `${entero.slice(0, 5)}/${resto.join('').slice(0, 4)}`
}

export function ExpedienteStep() {
  const editing = useContext(ProtocolEditingContext)
  const { user } = useAuth()
  const canCreateCatalog = (user?.roles ?? (user?.role ? [user.role] : [])).includes('SUPERADMIN')
  const {
    watch,
    setValue,
    getFieldState,
    formState: { dirtyFields },
    control,
  } = useFormContext<ProtocolFormValues>()

  const [openDestinationDialog, setOpenDestinationDialog] = useState(false)

  const isInstitutional = watch('isInstitutional')

  const institutions = useInstitutionsList({ page: 1, limit: CATALOG_LIMIT })
  const destinations = useDestinationsList({ page: 1, limit: CATALOG_LIMIT })

  const hospitalRegional = institutions.data?.data.find((institution) =>
    normalizeAlnum(institution.name).includes('hospitalregional'),
  )

  const destinationOptions: ComboboxOption[] = (destinations.data?.data ?? []).map((destination) => ({
    id: destination.id,
    label: destination.description,
  }))

  useEffect(() => {
    if (editing && !dirtyFields.isInstitutional) return
    if (isInstitutional && hospitalRegional) {
      setValue('executionLocation', hospitalRegional.name, { shouldValidate: getFieldState('executionLocation').isTouched || Boolean(getFieldState('executionLocation').error), shouldDirty: true })
    }
  }, [isInstitutional, hospitalRegional, setValue, getFieldState, editing, dirtyFields.isInstitutional])

  const handleInstitucionalChange = (checked: boolean) => {
    setValue('isInstitutional', checked, { shouldValidate: getFieldState('isInstitutional').isTouched || Boolean(getFieldState('isInstitutional').error), shouldDirty: true })
    if (checked) {
      setValue('executionLocation', hospitalRegional?.name ?? 'HOSPITAL REGIONAL DE LORETO', { shouldValidate: getFieldState('executionLocation').isTouched || Boolean(getFieldState('executionLocation').error), shouldDirty: true })
    } else {
      setValue('executionLocation', '', { shouldValidate: getFieldState('executionLocation').isTouched || Boolean(getFieldState('executionLocation').error), shouldDirty: true })
      setValue('destinationIds', [], { shouldValidate: getFieldState('destinationIds').isTouched || Boolean(getFieldState('destinationIds').error), shouldDirty: true })
    }
  }

  const institutionalDescription = isInstitutional
    ? 'Se ejecuta dentro del Hospital Regional de Loreto. Los memos (destinos) aplican.'
    : 'Se ejecuta fuera del Hospital Regional de Loreto. Los memos (destinos) no aplican.'
  const executionLocation = hospitalRegional?.name ?? 'HOSPITAL REGIONAL DE LORETO'

  return (
    <div data-slot="expediente-step" className="ex-wizard-expediente">
      <Stack as="section" gap={3} className="ex-surface ex-wizard-expediente__surface">
        <div data-slot="expediente-header" className="ex-wizard-expediente-header">
          <Controller name="expedientNumber" control={control} render={({ field, fieldState }) => (
            <div className="ex-form-field ex-wizard-expediente__number" data-invalid={Boolean(fieldState.error)}>
              <label htmlFor="expedientNumber" className="ex-form-label">
                N° de expediente<span data-slot="form-required" aria-hidden="true" className="ex-wizard-required"> *</span>
              </label>
              {/* hrl-nativo: Input no reenvía ref, id, onBlur ni maxLength. */}
              <input {...field} id="expedientNumber" required autoFocus maxLength={10}
                placeholder="542/2026" className="ex-wizard-input ex-wizard-code"
                aria-required="true" aria-invalid={Boolean(fieldState.error)}
                aria-describedby={fieldState.error ? 'expedientNumber-error' : undefined}
                onChange={(event) => field.onChange(formatExpedientNumber(event.target.value))} />
              {fieldState.error && <p role="alert" id="expedientNumber-error" className="ex-wizard-error">{fieldState.error.message}</p>}
            </div>
          )} />
          <div data-slot="expediente-reception-date" className="ex-wizard-expediente-reception-date">
            <FormInput name="receptionDate" label="Fecha de recepción" id="receptionDate" type="date" required />
          </div>
          <Controller name="isInstitutional" control={control} render={({ field }) => (
            <div className="ex-form-field ex-wizard-institutional">
              <Stack direction="row" align="center" wrap gap={2} data-slot="institutional-control" className="ex-wizard-institutional-control">
                {/* hrl-nativo: Tooltip omite controles habilitados; se conserva la ayuda sin añadir otro control. */}
                <span data-slot="institutional-tooltip-trigger" className="ex-wizard-institutional__trigger">
                  {/* hrl-nativo: Switch no reenvía ref, id, disabled ni eventos de foco. */}
                  <button type="button" role="switch" ref={field.ref} name={field.name} id="isInstitutional" aria-checked={isInstitutional}
                    className="ex-wizard-institutional__switch"
                    disabled={field.disabled} onBlur={field.onBlur}
                    onClick={() => handleInstitucionalChange(!isInstitutional)}
                    aria-describedby="isInstitutional-description"><span className="ex-wizard-institutional__thumb" /></button>
                  <span role="tooltip" className="ex-wizard-institutional__tip">{institutionalDescription}</span>
                </span>
                <label htmlFor="isInstitutional" className="ex-form-label">Proyecto institucional</label>
              </Stack>
              <span data-slot="institutional-description" id="isInstitutional-description" className="ex-protocolo-sr-only">
                {institutionalDescription}
              </span>
            </div>
          )} />
        </div>

        {isInstitutional ? (
          <div data-slot="execution-location" className="ex-wizard-execution-location"
            title={`Lugar de ejecución: ${executionLocation}`}>
            Lugar de ejecución: <strong data-slot="execution-location-name" className="ex-wizard-expediente__location-name">{executionLocation}</strong>
          </div>
        ) : (
          <FormInput name="executionLocation" label="Lugar de ejecución" id="executionLocation"
            placeholder="Nombre de la institución externa" required />
        )}

        <div data-slot="expediente-study-fields" className="ex-wizard-expediente-study-fields">
          <div data-slot="expediente-title" className="ex-wizard-expediente__study-field">
            <FormTextarea name="title" label="Título del proyecto" id="title"
              placeholder="Título completo del proyecto de investigación" rows={3} required />
          </div>
          <div data-slot="expediente-study-design" className="ex-wizard-expediente__study-field">
            <FormTextarea name="studyDesign" label="Diseño del estudio" id="studyDesign"
              placeholder="Ej: CUANTITATIVO, OBSERVACIONAL, TRANSVERSAL Y PROSPECTIVO..." rows={3} required />
          </div>
        </div>

        {isInstitutional && (
          <FormMultiCombobox name="destinationIds" label="Destinos (memos)" id="destinationIds"
            options={destinationOptions} loading={destinations.isPending} placeholder="Agregar destino (opcional)"
            onCreateNew={canCreateCatalog ? () => setOpenDestinationDialog(true) : undefined} />
        )}

        <LineasInvestigacionFields />
      </Stack>

      {openDestinationDialog && createPortal(
        <DestinationFormDialog open={openDestinationDialog} onClose={() => setOpenDestinationDialog(false)} destination={null} />,
        document.body,
      )}
    </div>
  )
}
