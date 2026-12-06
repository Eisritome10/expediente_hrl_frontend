import { formatDateOnly } from '@/lib/date-format'
import { useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { TriangleAlert } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { RadioCardGroup, type RadioCardOption } from '@/components/shared/RadioCardGroup'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useProtocol, useProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import {
  createProtocolFormDefaultValues,
  protocolToAmendmentFormValues,
  type ProtocolFormValues,
} from '@/features/protocolos/schemas/protocol.schema'
import { isEthicsCertificateExpired } from '@/lib/certificate-validity'

type TipoRegistro = 'nuevo' | 'enmienda'

const EXPIRED_CERTIFICATE_MESSAGE =
  'El protocolo original seleccionado no cuenta con una constancia de ética vigente. Venció o no dispone de certificado, por lo que no es posible realizar enmiendas.'

const OPTIONS: RadioCardOption<TipoRegistro>[] = [
  {
    value: 'nuevo',
    label: 'Nuevo protocolo',
    description: 'Registra un expediente que ingresa por primera vez al proceso.',
  },
  {
    value: 'enmienda',
    label: 'Enmienda de un protocolo finalizado',
    description:
      'Reabre los datos de un protocolo ya finalizado. La enmienda queda exonerada del pago de revisión.',
  },
]

export function TipoRegistroStep() {
  const {
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useFormContext<ProtocolFormValues>()

  const isAmendment = watch('isAmendment')
  const originalProtocolId = watch('originalProtocolId')
  const { data: selectedOriginal } = useProtocol(isAmendment && originalProtocolId ? originalProtocolId : null)
  const selectedCertificate = selectedOriginal?.ethicsCertificate ?? null
  const selectedCertificateExpired = isEthicsCertificateExpired(selectedCertificate)

  const handleChange = (value: TipoRegistro) => {
    if (value === 'nuevo') {
      // Volver a "Nuevo protocolo" parte de cero y descarta la precarga de la enmienda.
      reset(createProtocolFormDefaultValues())
      return
    }
    setValue('isAmendment', true, { shouldValidate: true })
  }

  return (
    <div data-slot="registration-type-step" className="space-y-4">
      <RadioCardGroup legend="Tipo de registro" value={isAmendment ? 'enmienda' : 'nuevo'}
        onChange={handleChange} options={OPTIONS} />

      {isAmendment && (
        <div data-slot="amendment-fields" className="space-y-3">
          <AmendmentPicker />
          {selectedOriginal && (
            <div data-slot="selected-original" className="space-y-2 text-sm">
              <p data-slot="selected-original-expedient">
                Protocolo original seleccionado:{' '}
                <strong data-slot="selected-expedient-number" className="font-mono tabular-nums">N° {selectedOriginal.expedientNumber}</strong>
              </p>
              {selectedCertificate && (
                <section data-slot="selected-certificate" aria-labelledby="selected-certificate-title" className="space-y-2">
                  <h3 data-slot="certificate-heading" id="selected-certificate-title" className="text-section font-semibold">
                    Codificación del documento:{' '}
                    <span data-slot="certificate-document-code" className="font-mono tabular-nums">{selectedCertificate.documentCode}</span>
                  </h3>
                  <p data-slot="certificate-registration">
                    Código de inscripción:{' '}
                    <strong data-slot="certificate-registration-code" className="font-mono tabular-nums">{selectedCertificate.registrationCode}</strong>
                  </p>
                  <div data-slot="certificate-validity" className="flex flex-wrap items-center gap-2">
                    <span data-slot="certificate-expiration" className="text-xs text-muted-foreground">
                      Vigencia hasta <span data-slot="certificate-expiration-date" className="font-mono tabular-nums">{formatDateOnly(selectedCertificate.expiresAt)}</span>
                    </span>
                    <Badge className={cn(selectedCertificateExpired ? 'bg-danger-soft text-danger-foreground' : 'bg-success-soft text-success-foreground')}>
                      {selectedCertificateExpired ? 'Constancia vencida' : 'Constancia vigente'}
                    </Badge>
                  </div>
                </section>
              )}
            </div>
          )}
          {errors.originalProtocolId && (
            <Alert variant="destructive"><AlertDescription>{errors.originalProtocolId.message}</AlertDescription></Alert>
          )}
        </div>
      )}
    </div>
  )
}

function AmendmentPicker() {
  const { reset } = useFormContext<ProtocolFormValues>()
  const [term, setTerm] = useState('')
  const [pickedId, setPickedId] = useState<string | null>(null)
  const debouncedTerm = useDebouncedValue(term, 300)
  const trimmedTerm = debouncedTerm.trim()

  const { data, isPending, isError } = useProtocolsList({
    page: 1,
    limit: 10,
    expedientNumber: trimmedTerm,
    stage: 'FINALIZED',
  })
  // Se carga al protocolo elegido y, una vez disponible, se precarga el formulario.
  const { data: original, isFetching } = useProtocol(pickedId)
  // Evita volver a precargar (y borrar cambios) cuando el protocolo se vuelve a buscar por refetch.
  const prefilledIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!original || prefilledIdRef.current === original.id) return
    prefilledIdRef.current = original.id
    // Sin constancia vigente no se precarga la enmienda: el registro quedaría bloqueado.
    if (isEthicsCertificateExpired(original.ethicsCertificate)) return
    reset(protocolToAmendmentFormValues(original))
  }, [original, reset])

  const results = trimmedTerm ? (data?.data ?? []) : []
  const certificateError =
    original && isEthicsCertificateExpired(original.ethicsCertificate) ? EXPIRED_CERTIFICATE_MESSAGE : null

  return (
    <Card className="gap-3 p-4">
      <h3 data-slot="amendment-picker-heading" className="text-section font-semibold">Enmienda de un protocolo finalizado</h3>
      <Alert className="bg-warning-soft text-warning-foreground" role="status">
        <TriangleAlert aria-hidden="true" />
        <AlertDescription className="text-warning-foreground">Si cambias el protocolo original se reemplazarán los datos del formulario con los de ese protocolo.</AlertDescription>
      </Alert>

      <Label htmlFor="amendment-search" className="sr-only">Buscar protocolo finalizado</Label>
      <Input id="amendment-search" value={term} className="h-8 font-mono tabular-nums"
        onChange={(event) => {
          setTerm(event.target.value)
          prefilledIdRef.current = null
          setPickedId(null)
        }}
        placeholder="Buscar por N° de expediente del protocolo finalizado" />

      {certificateError && <Alert variant="destructive"><AlertDescription>{certificateError}</AlertDescription></Alert>}
      {isFetching && (
        <div data-slot="original-loading" role="status" className="space-y-2">
          <span data-slot="original-loading-label" className="sr-only">Cargando el protocolo original…</span>
          <Skeleton className="h-8 w-full" />
        </div>
      )}

      {trimmedTerm && !isFetching && (
        <div data-slot="amendment-search-results" className="space-y-2">
          {isPending ? (
            <div data-slot="amendment-search-loading" role="status" className="space-y-2">
              <span data-slot="amendment-search-loading-label" className="sr-only">Buscando protocolos…</span>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : isError ? (
            <Alert variant="destructive"><AlertDescription>No se pudo buscar protocolos. Intenta nuevamente.</AlertDescription></Alert>
          ) : results.length === 0 ? (
            <p data-slot="amendment-empty" className="text-xs text-muted-foreground">No se encontraron protocolos finalizados con ese número.</p>
          ) : (
            <ul data-slot="amendment-results" className="space-y-2">
              {results.map((protocol) => {
                const expired = isEthicsCertificateExpired(protocol.ethicsCertificate)
                return (
                  <li data-slot="amendment-result" key={protocol.id}>
                    <Button type="button" variant="ghost" onClick={() => setPickedId(protocol.id)}
                      className="h-auto w-full flex-col items-start gap-1 bg-muted p-3 text-left whitespace-normal">
                      <span data-slot="amendment-result-heading" className="flex w-full flex-wrap items-center gap-2">
                        <strong data-slot="amendment-result-number" className="font-mono tabular-nums">{protocol.expedientNumber}</strong>
                        <Badge className={cn(expired ? 'bg-danger-soft text-danger-foreground' : 'bg-success-soft text-success-foreground')}>
                          {expired ? 'Constancia vencida / expirada' : 'Constancia vigente'}
                        </Badge>
                      </span>
                      <span data-slot="amendment-result-title" className="min-w-0 text-sm font-normal [overflow-wrap:anywhere]">{protocol.title}</span>
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </Card>
  )
}
