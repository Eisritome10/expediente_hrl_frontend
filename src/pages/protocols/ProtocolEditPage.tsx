import { useState, type JSX } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { FormProvider } from 'react-hook-form'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { FormAlert } from '@/components/ui/FormAlert'
import { Skeleton } from '@/components/ui/Skeleton'
import { useProtocolCorrectionForm } from '@/hooks/useProtocolCorrectionForm'
import { useProtocol } from '@/hooks/useProtocols'
import {
  protocolDetailPath,
  readCorrectionDraft,
  type ProtocolCorrectionDraft,
} from '@/pages/protocols/protocol-correction-draft'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import { DocumentacionStep } from '@/pages/protocols/steps/DocumentacionStep'
import { EquipoStep } from '@/pages/protocols/steps/EquipoStep'
import { ExpedienteStep } from '@/pages/protocols/steps/ExpedienteStep'
import { HistoriaClinicaStep } from '@/pages/protocols/steps/HistoriaClinicaStep'
import { InstitucionPagoStep } from '@/pages/protocols/steps/InstitucionPagoStep'
import type { Protocol } from '@/types/entities'

export function ProtocolEditPage(): JSX.Element {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { data: protocol, isPending, isError, error } = useProtocol(id ?? null)
  const [draft] = useState(() => readCorrectionDraft(location.state))
  const isObserved = protocol?.status === 'CIC_OBSERVED' || protocol?.status === 'CIEI_OBSERVED'

  const backToDetail = () => navigate(protocolDetailPath(id ?? ''), { replace: true })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Button type="button" variant="secondary" onClick={backToDetail} aria-label="Volver al detalle">
          <ArrowLeftIcon size={16} aria-hidden />
        </Button>
        <div>
          <h1 className="text-lg font-semibold text-text">
            Editar protocolo{protocol ? ` ${protocol.expedientNumber}` : ''}
          </h1>
          <p className="text-sm text-text-muted">Edita libremente cualquier campo del expediente.</p>
        </div>
      </div>

      {isPending ? (
        <Card className="p-6">
          <Skeleton className="mb-3 h-4 w-1/3" />
          <Skeleton className="mb-3 h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </Card>
      ) : isError ? (
        <div className="flex flex-col items-start gap-4">
          <FormAlert>{getProtocolErrorMessage(error)}</FormAlert>
          <Button type="button" variant="secondary" onClick={backToDetail}>
            Volver al detalle
          </Button>
        </div>
      ) : !isObserved ? (
        <Card className="flex flex-col items-start gap-4 p-6">
          <p className="text-sm text-text-muted">
            Solo se puede corregir un protocolo que esté observado por el Comité de Investigación Clínica o el Comité de Ética en Investigación.
          </p>
          <Button type="button" variant="secondary" onClick={backToDetail}>
            Volver al detalle
          </Button>
        </Card>
      ) : (
        <ProtocolEditForm protocol={protocol} draft={draft} />
      )}
    </div>
  )
}

function ProtocolEditForm({
  protocol,
  draft,
}: {
  protocol: Protocol
  draft: ProtocolCorrectionDraft | undefined
}): JSX.Element {
  const navigate = useNavigate()
  const { methods } = useProtocolCorrectionForm(protocol, draft?.values)
  const comment = draft?.values.correctionComment ?? ''
  const [formError, setFormError] = useState<string | null>(null)

  const onValid = () => {
    const values = { ...methods.getValues(), correctionComment: comment }
    navigate(protocolDetailPath(protocol.id), {
      replace: true,
      state: { correctionDraft: { values } },
    })
  }

  const onInvalid = () => {
    setFormError('Revisa los campos marcados antes de guardar.')
  }

  const saveAndReturn = async () => {
    setFormError(null)
    await methods.handleSubmit(onValid, onInvalid)()
  }

  const cancel = () => {
    if (draft) {
      navigate(protocolDetailPath(protocol.id), { replace: true, state: { correctionDraft: draft } })
      return
    }
    navigate(protocolDetailPath(protocol.id), { replace: true })
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={(e) => e.preventDefault()} noValidate className="flex flex-col gap-6">
        <p className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
          Los cambios aún no se envían: al guardar volverás a la corrección, donde los confirmas junto con tu comentario.
        </p>

        <Card className="p-6">
          <section aria-labelledby="edit-expediente-title" className="flex flex-col gap-4">
            <h2 id="edit-expediente-title" className="text-base font-semibold text-text">
              Expediente
            </h2>
            <ExpedienteStep />
          </section>
        </Card>

        <Card className="p-6">
          <section aria-labelledby="edit-equipo-title" className="flex flex-col gap-4">
            <h2 id="edit-equipo-title" className="text-base font-semibold text-text">
              Equipo y líneas
            </h2>
            <EquipoStep />
          </section>
        </Card>

        <Card className="p-6">
          <section aria-labelledby="edit-institucion-pago-title" className="flex flex-col gap-4">
            <h2 id="edit-institucion-pago-title" className="text-base font-semibold text-text">
              Institución y pago
            </h2>
            <InstitucionPagoStep />
          </section>
        </Card>

        <Card className="p-6">
          <section aria-labelledby="edit-historia-clinica-title" className="flex flex-col gap-4">
            <h2 id="edit-historia-clinica-title" className="text-base font-semibold text-text">
              Historia clínica
            </h2>
            <HistoriaClinicaStep />
          </section>
        </Card>

        <Card className="p-6">
          <section aria-labelledby="edit-documentacion-title" className="flex flex-col gap-4">
            <h2 id="edit-documentacion-title" className="text-base font-semibold text-text">
              Documentación
            </h2>
            <DocumentacionStep />
          </section>
        </Card>

        {formError && <FormAlert>{formError}</FormAlert>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={cancel}>
            Cancelar
          </Button>
          <Button type="button" loading={methods.formState.isSubmitting} onClick={saveAndReturn}>
            Guardar y volver
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
