import { useAuth } from '@/hooks/useAuth'
import { useContext } from 'react'
import { ProtocolEditingContext } from '@/pages/protocols/steps/editing-context'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext } from 'react-hook-form'
import { Alert, Grid, Icon, Input, Stack, Switch } from '@hrl/core-ui'
import { FormInput, FormTextarea } from '@/components/shared/form'
import { FormKitControl } from '@/components/shared/form/FormInput'
import { MultiCombobox, type ComboboxOption } from '@/components/shared/MultiCombobox'
import { FormComboboxField } from '@/components/shared/form/FormCombobox'
import { useDestinationsList } from '@/hooks/useDestinations'
import { useInstitutionsList } from '@/hooks/useInstitutions'
import { DestinationFormDialog } from '@/pages/destinations/DestinationFormDialog'
import { normalizeAlnum, type ProtocolFormValues } from '@/schemas/protocol.schema'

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
      setValue('executionLocation', hospitalRegional.name, { shouldValidate: true, shouldDirty: true })
    }
  }, [isInstitutional, hospitalRegional, setValue, editing, dirtyFields.isInstitutional])

  const handleInstitucionalChange = (checked: boolean) => {
    setValue('isInstitutional', checked, { shouldValidate: true, shouldDirty: true })
    if (checked) {
      setValue('executionLocation', hospitalRegional?.name ?? 'HOSPITAL REGIONAL DE LORETO', { shouldValidate: true, shouldDirty: true })
    } else {
      setValue('executionLocation', '', { shouldValidate: true, shouldDirty: true })
      setValue('destinationIds', [], { shouldValidate: true, shouldDirty: true })
    }
  }

  return (
    <Stack gap={4} className="ex-protocol-step ex-protocol-expedient">
      {/* hrl-nativo: texto introductorio del paso sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">Datos generales del expediente que se está recibiendo.</p>

      <Grid gap={4} className="ex-protocol-fields ex-protocol-expedient-header"
        style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
        <Controller name="expedientNumber" control={control} render={({ field, fieldState }) => (
          <FormKitControl controlRef={field.ref} onBlur={field.onBlur}
            attributes={{ id: 'expedientNumber', maxlength: 10, 'aria-required': 'true' }}>
            <Input label="N° de expediente" required autoFocus placeholder="542/2026"
              hint='Número y año separados por "/", p. ej. 542/2026.'
              value={field.value} error={fieldState.error?.message}
              onChange={(event) => field.onChange(formatExpedientNumber(event.target.value))} />
          </FormKitControl>
        )} />
        <FormInput name="receptionDate" label="Fecha de recepción" id="receptionDate" type="date" required />
        <Controller name="isInstitutional" control={control} render={({ field }) => (
          <FormKitControl controlRef={field.ref} onBlur={field.onBlur}>
            <Switch checked={isInstitutional} onChange={handleInstitucionalChange}
              label="Proyecto institucional"
              description={isInstitutional
                ? 'Se ejecuta dentro del Hospital Regional de Loreto. Los memos (destinos) aplican.'
                : 'Se ejecuta fuera del Hospital Regional de Loreto. Los memos (destinos) no aplican.'} />
          </FormKitControl>
        )} />
      </Grid>

      {isInstitutional ? (
        <Alert tone="info">
          {/* GAP-ICON: BuildingsIcon -> sh-home */}
          <Icon name="sh-home" size={16} />{' '}
          Lugar de ejecución: {/* hrl-nativo: énfasis del lugar de ejecución fijo. */}
          <strong>{hospitalRegional?.name ?? 'HOSPITAL REGIONAL DE LORETO'}</strong>
        </Alert>
      ) : (
        <FormInput name="executionLocation" label="Lugar de ejecución" id="executionLocation"
          placeholder="Nombre de la institución externa" required />
      )}

      <Grid gap={4} className="ex-protocol-fields ex-protocol-fields-halves"
        style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
        <FormTextarea name="title" label="Título del proyecto" id="title"
          placeholder="Título completo del proyecto de investigación" rows={3} required />
        <FormTextarea name="studyDesign" label="Diseño del estudio" id="studyDesign"
          placeholder="Ej: CUANTITATIVO, OBSERVACIONAL, TRANSVERSAL Y PROSPECTIVO..." rows={3} required />
      </Grid>

      {isInstitutional && (
        <Controller name="destinationIds" control={control} render={({ field }) => (
          <FormComboboxField label="Destinos (memos)" id="destinationIds" controlRef={field.ref} onBlur={field.onBlur}>
            <MultiCombobox options={destinationOptions} value={field.value} onChange={field.onChange}
              loading={destinations.isPending} label="destinos" placeholder="Agregar destino (opcional)"
              onCreateNew={canCreateCatalog ? () => setOpenDestinationDialog(true) : undefined} />
          </FormComboboxField>
        )} />
      )}

      {openDestinationDialog && createPortal(
        <DestinationFormDialog open={openDestinationDialog} onClose={() => setOpenDestinationDialog(false)} destination={null} />,
        document.body,
      )}
    </Stack>
  )
}
