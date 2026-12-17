import { formatDateOnly } from '@/lib/date-format'
import { useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { Alert, Badge, Button, Skeleton, Stack } from '@hrl/core-ui'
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
    <Stack gap={4} data-slot="registration-type-step" className="ex-wizard-step">
      <Stack as="section" gap={3} className="ex-surface ex-wizard-card">
        <RadioCardGroup legend="Tipo de registro" hideLegend value={isAmendment ? 'enmienda' : 'nuevo'}
          onChange={handleChange} options={OPTIONS} />
      </Stack>

      {isAmendment && (
        <Stack gap={3} data-slot="amendment-fields" className="ex-wizard-section">
          <AmendmentPicker />
          {selectedOriginal && (
            <Stack gap={2} data-slot="selected-original" className="ex-wizard-original">
              <p data-slot="selected-original-expedient">
                Protocolo original seleccionado:{' '}
                <strong data-slot="selected-expedient-number" className="ex-wizard-code">N° {selectedOriginal.expedientNumber}</strong>
              </p>
              {selectedCertificate && (
                <Stack as="section" gap={2} data-slot="selected-certificate" aria-labelledby="selected-certificate-title" className="ex-wizard-details">
                  <h3 data-slot="certificate-heading" id="selected-certificate-title" className="ex-wizard-heading">
                    Codificación del documento:{' '}
                    <span data-slot="certificate-document-code" className="ex-wizard-code">{selectedCertificate.documentCode}</span>
                  </h3>
                  <p data-slot="certificate-registration">
                    Código de inscripción:{' '}
                    <strong data-slot="certificate-registration-code" className="ex-wizard-code">{selectedCertificate.registrationCode}</strong>
                  </p>
                  <Stack direction="row" align="center" wrap gap={2} data-slot="certificate-validity" className="ex-wizard-certificate-validity">
                    <span data-slot="certificate-expiration" className="ex-wizard-hint">
                      Vigencia hasta <span data-slot="certificate-expiration-date" className="ex-wizard-code">{formatDateOnly(selectedCertificate.expiresAt)}</span>
                    </span>
                    <Badge tone={selectedCertificateExpired ? 'crit' : 'ok'}
                      label={selectedCertificateExpired ? 'Constancia vencida' : 'Constancia vigente'} />
                  </Stack>
                </Stack>
              )}
            </Stack>
          )}
          {errors.originalProtocolId && (
            <Alert tone="error">{errors.originalProtocolId.message}</Alert>
          )}
        </Stack>
      )}
    </Stack>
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
    <Stack as="section" gap={3} className="ex-surface ex-wizard-card ex-wizard-picker">
      <h3 data-slot="amendment-picker-heading" className="ex-wizard-heading">Seleccionar protocolo original</h3>
      <Alert tone="warning">
        Si cambias el protocolo original se reemplazarán los datos del formulario con los de ese protocolo.
      </Alert>

      <label htmlFor="amendment-search" className="ex-protocolo-sr-only">Buscar protocolo finalizado</label>
      {/* hrl-nativo: Input no reenvía id para la etiqueta del buscador. */}
      <input id="amendment-search" value={term} className="ex-wizard-input ex-wizard-code"
        onChange={(event) => {
          setTerm(event.target.value)
          prefilledIdRef.current = null
          setPickedId(null)
        }}
        placeholder="Buscar por N° de expediente del protocolo finalizado" />

      {certificateError && <Alert tone="error">{certificateError}</Alert>}
      {isFetching && (
        <Stack gap={2} data-slot="original-loading" role="status" className="ex-wizard-details">
          <span data-slot="original-loading-label" className="ex-protocolo-sr-only">Cargando el protocolo original…</span>
          <Skeleton height={32} width="100%" />
        </Stack>
      )}

      {trimmedTerm && !isFetching && (
        <Stack gap={2} data-slot="amendment-search-results" className="ex-wizard-details">
          {isPending ? (
            <Stack gap={2} data-slot="amendment-search-loading" role="status" className="ex-wizard-details">
              <span data-slot="amendment-search-loading-label" className="ex-protocolo-sr-only">Buscando protocolos…</span>
              <Skeleton height={64} width="100%" />
              <Skeleton height={64} width="100%" />
            </Stack>
          ) : isError ? (
            <Alert tone="error">No se pudo buscar protocolos. Intenta nuevamente.</Alert>
          ) : results.length === 0 ? (
            <p data-slot="amendment-empty" className="ex-wizard-hint">No se encontraron protocolos finalizados con ese número.</p>
          ) : (
            <ul data-slot="amendment-results" className="ex-wizard-amendment-results">
              {results.map((protocol) => {
                const expired = isEthicsCertificateExpired(protocol.ethicsCertificate)
                return (
                  <li data-slot="amendment-result" key={protocol.id}>
                    <Button type="button" tone="plain" onClick={() => setPickedId(protocol.id)}
                      className="ex-wizard-amendment-result-button">
                      <Stack as="span" direction="row" align="center" wrap gap={2} data-slot="amendment-result-heading" className="ex-wizard-amendment-result-heading">
                        <strong data-slot="amendment-result-number" className="ex-wizard-code">{protocol.expedientNumber}</strong>
                        <Badge tone={expired ? 'crit' : 'ok'}
                          label={expired ? 'Constancia vencida / expirada' : 'Constancia vigente'} />
                      </Stack>
                      <span data-slot="amendment-result-title" className="ex-wizard-amendment-result-title">{protocol.title}</span>
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </Stack>
      )}
    </Stack>
  )
}
