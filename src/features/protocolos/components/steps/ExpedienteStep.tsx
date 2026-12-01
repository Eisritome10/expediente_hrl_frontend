import { useAuth } from '@/hooks/useAuth'
import { useContext } from 'react'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext } from 'react-hook-form'
import { Card } from '@/components/ui/card'
import { Field, FieldLabel, FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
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
    <div data-slot="expediente-step" className="@container">
      <Card className="block space-y-3.5 p-4">
        <div data-slot="expediente-header" className="grid items-start gap-3 @xl:grid-cols-12">
          <Controller name="expedientNumber" control={control} render={({ field, fieldState }) => (
            <Field className="gap-1.5 @xl:col-span-3" data-invalid={Boolean(fieldState.error)}>
              <FieldLabel htmlFor="expedientNumber" className="text-xs font-medium">
                N° de expediente<span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>
              </FieldLabel>
              <Input {...field} id="expedientNumber" required autoFocus maxLength={10}
                placeholder="542/2026" className="h-8 font-mono tabular-nums"
                aria-required="true" aria-invalid={Boolean(fieldState.error)}
                aria-describedby={fieldState.error ? 'expedientNumber-error' : undefined}
                onChange={(event) => field.onChange(formatExpedientNumber(event.target.value))} />
              <FieldError id="expedientNumber-error">{fieldState.error?.message}</FieldError>
            </Field>
          )} />
          <div data-slot="expediente-reception-date" className="min-w-0 @xl:col-span-3 [&_button]:font-mono [&_button]:tabular-nums">
            <FormInput name="receptionDate" label="Fecha de recepción" id="receptionDate" type="date" required />
          </div>
          <Controller name="isInstitutional" control={control} render={({ field }) => (
            <Field className="gap-1.5 @xl:col-span-6 @xl:pt-[22px]">
              <div data-slot="institutional-control" className="flex min-h-8 items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span data-slot="institutional-tooltip-trigger" className="inline-flex">
                      <Switch ref={field.ref} name={field.name} id="isInstitutional" checked={isInstitutional}
                        disabled={field.disabled} onBlur={field.onBlur}
                        onCheckedChange={handleInstitucionalChange}
                        aria-describedby="isInstitutional-description" />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-72">{institutionalDescription}</TooltipContent>
                </Tooltip>
                <FieldLabel htmlFor="isInstitutional" className="text-xs font-medium">Proyecto institucional</FieldLabel>
              </div>
              <span data-slot="institutional-description" id="isInstitutional-description" className="sr-only">
                {institutionalDescription}
              </span>
            </Field>
          )} />
        </div>

        {isInstitutional ? (
          <div data-slot="execution-location" className="truncate bg-muted px-3 py-2 text-xs"
            title={`Lugar de ejecución: ${executionLocation}`}>
            Lugar de ejecución: <strong data-slot="execution-location-name" className="font-medium">{executionLocation}</strong>
          </div>
        ) : (
          <FormInput name="executionLocation" label="Lugar de ejecución" id="executionLocation"
            placeholder="Nombre de la institución externa" required />
        )}

        <div data-slot="expediente-study-fields" className="grid gap-3 @xl:grid-cols-12 [&_textarea]:min-h-[72px]">
          <div data-slot="expediente-title" className="min-w-0 @xl:col-span-6">
            <FormTextarea name="title" label="Título del proyecto" id="title"
              placeholder="Título completo del proyecto de investigación" rows={3} required />
          </div>
          <div data-slot="expediente-study-design" className="min-w-0 @xl:col-span-6">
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
      </Card>

      {openDestinationDialog && createPortal(
        <DestinationFormDialog open={openDestinationDialog} onClose={() => setOpenDestinationDialog(false)} destination={null} />,
        document.body,
      )}
    </div>
  )
}
