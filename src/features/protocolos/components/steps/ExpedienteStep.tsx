import { useAuth } from '@/hooks/useAuth'
import { useContext } from 'react'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { useState, useEffect } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { Stack } from '@hrl/core-ui'
import { FormCombobox, FormInput, FormTextarea, FormMultiCombobox } from '@/components/shared/form'
import type { ComboboxOption } from '@/components/shared/MultiCombobox'
import { useDestinationsList } from '@/hooks/useDestinations'
import { useInstitutionsList } from '@/hooks/useInstitutions'
import { DestinationFormDialog } from '@/pages/destinations/DestinationFormDialog'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import { normalizeAlnum, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import { LineasInvestigacionFields } from '@/features/protocolos/components/steps/LineasInvestigacionFields'
import { appendUniqueSelection, mergeCreatedOptions } from '@/features/protocolos/components/wizard-quick-create'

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
    getValues,
    setValue,
    getFieldState,
    formState: { dirtyFields },
    control,
  } = useFormContext<ProtocolFormValues>()

  const [openDestinationDialog, setOpenDestinationDialog] = useState(false)
  const [openInstitutionDialog, setOpenInstitutionDialog] = useState(false)
  const [createdDestinations, setCreatedDestinations] = useState<ComboboxOption[]>([])

  const isInstitutional = watch('isInstitutional')
  const currentExecutionLocation = watch('executionLocation')

  const institutions = useInstitutionsList({ page: 1, limit: CATALOG_LIMIT })
  const destinations = useDestinationsList({ page: 1, limit: CATALOG_LIMIT })

  const isHospitalRegional = (name: string) => normalizeAlnum(name).includes('hospitalregional')

  const hospitalRegional = institutions.data?.data.find((institution) =>
    isHospitalRegional(institution.name),
  )

  const executionLocationOptions: ComboboxOption[] = (() => {
    const seen = new Set<string>()
    const options: ComboboxOption[] = []
    for (const institution of institutions.data?.data ?? []) {
      if (isHospitalRegional(institution.name)) continue
      if (seen.has(institution.name)) continue
      seen.add(institution.name)
      options.push({ id: institution.name, label: institution.name })
    }
    if (
      currentExecutionLocation &&
      !isInstitutional &&
      !isHospitalRegional(currentExecutionLocation) &&
      !seen.has(currentExecutionLocation)
    ) {
      options.unshift({ id: currentExecutionLocation, label: currentExecutionLocation })
    }
    return options
  })()

  const destinationOptions: ComboboxOption[] = mergeCreatedOptions(
    (destinations.data?.data ?? []).map((destination) => ({
      id: destination.id,
      label: destination.description,
    })),
    createdDestinations,
  )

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
              <span className="ex-form-label" aria-hidden="true">Ámbito</span>
              <Stack direction="row" align="center" gap={2} data-slot="institutional-control" className="ex-wizard-institutional-control">
                {/* hrl-nativo: Tooltip omite controles habilitados; se conserva la ayuda sin añadir otro control. */}
                <span data-slot="institutional-tooltip-trigger" className="ex-wizard-institutional__trigger">
                  {/* hrl-nativo: Switch no reenvía ref, id, disabled ni eventos de foco. */}
                  <button type="button" role="switch" ref={field.ref} name={field.name} id="isInstitutional" aria-checked={isInstitutional}
                    className="ex-wizard-institutional__switch" aria-labelledby="isInstitutional-label"
                    disabled={field.disabled} onBlur={field.onBlur}
                    onClick={() => handleInstitucionalChange(!isInstitutional)}
                    aria-describedby="isInstitutional-description"><span className="ex-wizard-institutional__thumb" /></button>
                  <span role="tooltip" className="ex-wizard-institutional__tip">{institutionalDescription}</span>
                </span>
                <label id="isInstitutional-label" htmlFor="isInstitutional" className="ex-wizard-institutional__label">Proyecto institucional</label>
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
          <FormCombobox
            name="executionLocation"
            control={control}
            label="Lugar de ejecución"
            id="executionLocation"
            required
            options={executionLocationOptions}
            loading={institutions.isPending}
            placeholder="Selecciona la institución externa"
            createLabel="Nueva institución"
            onCreateNew={canCreateCatalog ? () => setOpenInstitutionDialog(true) : undefined}
          />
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

      {openDestinationDialog && (
        <DestinationFormDialog
          open={openDestinationDialog}
          variant="dialog"
          onClose={() => setOpenDestinationDialog(false)}
          destination={null}
          onCreated={(created) => {
            setCreatedDestinations((prev) => mergeCreatedOptions(prev, [{ id: created.id, label: created.description }]))
            const nextIds = appendUniqueSelection(getValues('destinationIds'), created.id)
            setValue('destinationIds', nextIds, { shouldValidate: true, shouldDirty: true })
          }}
        />
      )}
      {openInstitutionDialog && (
        <InstitutionFormDialog
          open={openInstitutionDialog}
          variant="dialog"
          onClose={() => setOpenInstitutionDialog(false)}
          institution={null}
          onCreated={(created) => {
            if (!isHospitalRegional(created.name)) {
              setValue('executionLocation', created.name, { shouldValidate: true, shouldDirty: true })
            }
          }}
        />
      )}
    </div>
  )
}
