import { useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { Alert, Badge, Button, Card, Icon, Input, Stack } from '@hrl/core-ui'
import { RadioCardGroup, type RadioCardOption } from '@/components/shared/RadioCardGroup'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useProtocol, useProtocolsList } from '@/hooks/useProtocols'
import {
  protocolFormDefaultValues,
  protocolToAmendmentFormValues,
  type ProtocolFormValues,
} from '@/schemas/protocol.schema'
import type { EthicsCertificate } from '@/types/entities'

type TipoRegistro = 'nuevo' | 'enmienda'

const EXPIRED_CERTIFICATE_MESSAGE =
  'El protocolo original seleccionado no cuenta con una constancia de ética vigente. Venció o no dispone de certificado, por lo que no es posible realizar enmiendas.'

/** Una constancia vencida o inexistente impide registrar enmiendas. */
function isEthicsCertificateExpired(certificate?: EthicsCertificate | null): boolean {
  if (!certificate) return true
  if (certificate.status === 'EXPIRADO') return true
  return new Date(certificate.fechaExpiracion) < new Date()
}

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
      reset(protocolFormDefaultValues)
      return
    }
    setValue('isAmendment', true, { shouldValidate: true })
  }

  return (
    <Stack gap={5}>
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">
        Elige si registras un protocolo nuevo o una enmienda de uno ya finalizado.
      </p>

      <RadioCardGroup legend="Tipo de registro" value={isAmendment ? 'enmienda' : 'nuevo'}
        onChange={handleChange} options={OPTIONS} />

      {isAmendment && (
        <Stack gap={3}>
          <AmendmentPicker />
          {selectedOriginal && (
            <Stack gap={2}>
              {/* hrl-nativo: texto y énfasis del protocolo seleccionado. */}
              <p className="ex-protocol-step-text">
                Protocolo original seleccionado:{' '}
                <strong>N° {selectedOriginal.expedientNumber}</strong>
              </p>
              {selectedCertificate && (
                <Card title={<>Codificación del documento:{' '}{selectedCertificate.codigoDocumento}</>} headingLevel={3}>
                  <Stack gap={2}>
                    {/* hrl-nativo: datos descriptivos de la constancia. */}
                    <p className="ex-protocol-step-text">
                      Código de inscripción:{' '}<strong>{selectedCertificate.codigoInscripcion}</strong>
                    </p>
                    <Stack direction="row" wrap align="center" gap={2}>
                      {/* hrl-nativo: texto de vigencia junto a su insignia. */}
                      <span className="ex-protocol-step-description">
                        Vigencia hasta {selectedCertificate.fechaExpiracion.slice(0, 10)}
                      </span>
                      <Badge tone={selectedCertificateExpired ? 'crit' : 'ok'}
                        label={selectedCertificateExpired ? 'Constancia vencida' : 'Constancia vigente'} />
                    </Stack>
                  </Stack>
                </Card>
              )}
            </Stack>
          )}
          {errors.originalProtocolId && <Alert tone="error">{errors.originalProtocolId.message}</Alert>}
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
    status: 'FINALIZED',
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
    <Card title="Enmienda de un protocolo finalizado" headingLevel={3}>
      <Stack gap={3}>
        <Stack direction="row" align="start" gap={2} className="ex-protocol-amendment-warning" role="status">
          <Icon name="sh-crit" size={18} />
          {/* hrl-nativo: aviso con el icono WarningCircleIcon mapeado a sh-crit. */}
          <p className="ex-protocol-step-text">Si cambias el protocolo original se reemplazarán los datos del formulario con los de ese protocolo.</p>
        </Stack>

        <Input label="Buscar protocolo finalizado" labelHidden searchIcon value={term}
          onChange={(event) => {
            setTerm(event.target.value)
            prefilledIdRef.current = null
            setPickedId(null)
          }}
          placeholder="Buscar por N° de expediente del protocolo finalizado" />

        {certificateError && <Alert tone="error">{certificateError}</Alert>}
        {isFetching && (
          // hrl-nativo: estado textual de carga del protocolo original.
          <p className="ex-protocol-step-description" role="status">Cargando el protocolo original…</p>
        )}

        {trimmedTerm && !isFetching && (
          <Stack gap={2}>
            {isPending ? (
              // hrl-nativo: estado textual de búsqueda.
              <p className="ex-protocol-step-description" role="status">Buscando protocolos…</p>
            ) : isError ? (
              <Alert tone="error">No se pudo buscar protocolos. Intenta nuevamente.</Alert>
            ) : results.length === 0 ? (
              // hrl-nativo: resultado vacío de la búsqueda.
              <p className="ex-protocol-step-description">No se encontraron protocolos finalizados con ese número.</p>
            ) : (
              <Stack as="ul" gap={2} className="ex-protocol-amendment-results">
                {results.map((protocol) => {
                  const expired = isEthicsCertificateExpired(protocol.ethicsCertificate)
                  return (
                    // hrl-nativo: elemento semántico de la lista de protocolos encontrados.
                    <li key={protocol.id}>
                      <Button type="button" tone="ghost" onClick={() => setPickedId(protocol.id)}
                        className="ex-protocol-amendment-result">
                        {/* hrl-nativo: contenido descriptivo del botón, con texto e insignia. */}
                        <span className="ex-protocol-amendment-result-heading">
                          <strong>{protocol.expedientNumber}</strong>
                          <Badge tone={expired ? 'crit' : 'ok'}
                            label={expired ? 'Constancia vencida / expirada' : 'Constancia vigente'} />
                        </span>
                        <span className="ex-protocol-amendment-result-title">{protocol.title}</span>
                      </Button>
                    </li>
                  )
                })}
              </Stack>
            )}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
