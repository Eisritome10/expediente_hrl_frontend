import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext } from 'react-hook-form'
import { BuildingsIcon } from '@phosphor-icons/react'
import { FormField, Input, Textarea } from '@/components/ui/Input'
import { MultiCombobox, type ComboboxOption } from '@/components/ui/MultiCombobox'
import { Switch } from '@/components/ui/Switch'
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
  const {
    register,
    watch,
    setValue,
    control,
    formState: { errors },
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
    if (isInstitutional && hospitalRegional) {
      setValue('executionLocation', hospitalRegional.name, { shouldValidate: true })
    }
  }, [isInstitutional, hospitalRegional, setValue])

  const handleInstitucionalChange = (checked: boolean) => {
    setValue('isInstitutional', checked, { shouldValidate: true })
    if (checked) {
      setValue('executionLocation', hospitalRegional?.name ?? 'HOSPITAL REGIONAL DE LORETO', { shouldValidate: true })
    } else {
      setValue('executionLocation', '', { shouldValidate: true })
      setValue('destinationIds', [], { shouldValidate: true })
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">Datos generales del expediente que se está recibiendo.</p>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          label="N° de expediente"
          htmlFor="expedientNumber"
          hint='Número y año separados por "/", p. ej. 542/2026.'
          error={errors.expedientNumber?.message}
          required
        >
          <Input
            id="expedientNumber"
            autoFocus
            maxLength={10}
            placeholder="542/2026"
            error={errors.expedientNumber?.message}
            {...register('expedientNumber', {
              onChange: (e) => {
                e.target.value = formatExpedientNumber(e.target.value)
              },
            })}
          />
        </FormField>

        <FormField label="Fecha de recepción" htmlFor="receptionDate" error={errors.receptionDate?.message} required>
          <Input id="receptionDate" type="date" error={errors.receptionDate?.message} {...register('receptionDate')} />
        </FormField>
      </div>

      <FormField label="Título del proyecto" htmlFor="title" error={errors.title?.message} required>
        <Textarea id="title" placeholder="Título completo del proyecto de investigación" error={errors.title?.message} {...register('title')} />
      </FormField>

      <FormField label="Diseño del estudio" htmlFor="studyDesign" error={errors.studyDesign?.message} required>
        <Textarea
          id="studyDesign"
          placeholder="Ej: CUANTITATIVO, OBSERVACIONAL, TRANSVERSAL Y PROSPECTIVO..."
          error={errors.studyDesign?.message}
          {...register('studyDesign')}
        />
      </FormField>

      <Switch
        checked={isInstitutional}
        onChange={handleInstitucionalChange}
        label="Proyecto institucional"
        description={
          isInstitutional
            ? 'Se ejecuta dentro del Hospital Regional de Loreto. Los memos (destinos) aplican.'
            : 'Se ejecuta fuera del Hospital Regional de Loreto. Los memos (destinos) no aplican.'
        }
      />

      {isInstitutional ? (
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5 text-sm text-text">
          <BuildingsIcon size={16} className="shrink-0 text-brand-700" />
          Lugar de ejecución: <span className="font-medium">{hospitalRegional?.name ?? 'HOSPITAL REGIONAL DE LORETO'}</span>
        </div>
      ) : (
        <FormField label="Lugar de ejecución" htmlFor="executionLocation" error={errors.executionLocation?.message} required>
          <Input
            id="executionLocation"
            placeholder="Nombre de la institución externa"
            error={errors.executionLocation?.message}
            {...register('executionLocation')}
          />
        </FormField>
      )}

      {isInstitutional && (
        <FormField label="Destinos (memos)" htmlFor="destinationIds">
          <Controller
            name="destinationIds"
            control={control}
            render={({ field }) => (
              <MultiCombobox
                options={destinationOptions}
                value={field.value}
                onChange={field.onChange}
                loading={destinations.isPending}
                placeholder="Agregar destino (opcional)"
                label="destinos"
                onCreateNew={() => setOpenDestinationDialog(true)}
              />
            )}
          />
        </FormField>
      )}

      {createPortal(
        <>
          <DestinationFormDialog open={openDestinationDialog} onClose={() => setOpenDestinationDialog(false)} destination={null} />
        </>,
        document.body,
      )}
    </div>
  )
}
