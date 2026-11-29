import { useState, type JSX } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { FormProvider, type Path, type SubmitErrorHandler } from 'react-hook-form'
import { Alert, Button, Card, Icon, PageActions, Skeleton, Stack, Steps } from '@hrl/core-ui'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolCorrectionForm } from '@/hooks/useProtocolCorrectionForm'
import { useProtocol } from '@/hooks/useProtocols'
import {
  protocolDetailPath,
  readCorrectionDraft,
  type ProtocolCorrectionDraft,
} from '@/pages/protocols/protocol-correction-draft'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import { ProtocolEditingContext } from '@/pages/protocols/steps/editing-context'
import { DocumentacionStep } from '@/pages/protocols/steps/DocumentacionStep'
import { DocumentosAdjuntadosStep } from '@/pages/protocols/steps/DocumentosAdjuntadosStep'
import { EquipoStep } from '@/pages/protocols/steps/EquipoStep'
import { ExpedienteStep } from '@/pages/protocols/steps/ExpedienteStep'
import { HistoriaClinicaStep } from '@/pages/protocols/steps/HistoriaClinicaStep'
import { InstitucionPagoStep } from '@/pages/protocols/steps/InstitucionPagoStep'
import type { ProtocolCorrectionFormValues } from '@/schemas/protocol-correction.schema'
import { protocolStepFields } from '@/schemas/protocol.schema'
import type { Protocol } from '@/types/entities'

const EDIT_STEPS = [
  { id: 'expediente', label: 'Expediente', Component: ExpedienteStep },
  { id: 'equipo', label: 'Equipo y líneas', Component: EquipoStep },
  { id: 'institucionPago', label: 'Institución y pago', Component: InstitucionPagoStep },
  { id: 'historiaClinica', label: 'Técnicas e Instrumentos', Component: HistoriaClinicaStep },
  { id: 'documentacion', label: 'Documentación', Component: DocumentacionStep },
  { id: 'documentos', label: 'Documentos adjuntados', Component: DocumentosAdjuntadosStep },
]

function editStepFields(id: string): (keyof ProtocolCorrectionFormValues)[] {
  if (id === 'institucionPago') return [...protocolStepFields.institucion, ...protocolStepFields.pago]
  return id === 'documentacion'
    ? ['informedConsent', 'departmentDirectedPermission', 'ethicsCertificateId', 'ethicsCertificateDate']
    : protocolStepFields[id] ?? []
}

export function ProtocolEditPage({ committee = false }: { committee?: boolean }): JSX.Element {
  const { user } = useAuth()
  const roles = Array.from(new Set([...(user?.roles ?? []), ...(user?.role ? [user.role] : [])]))
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { data: protocol, isPending, isError, error } = useProtocol(id ?? null)
  const [draft] = useState(() => readCorrectionDraft(location.state))
  const isObserved = protocol?.status === 'CIC_OBSERVED' || protocol?.status === 'CIEI_OBSERVED'
  const canCorrect = roles.includes('SUPERADMIN') || roles.includes('ADMIN') ||
    (roles.includes('CIC') && protocol?.status === 'CIC_OBSERVED') ||
    (roles.includes('CIEI') && protocol?.status === 'CIEI_OBSERVED')

  const backToDetail = () => navigate(protocolDetailPath(id ?? '', committee), { replace: true })

  return (
    <Stack gap={5}>
      <PageActions>
        <Button type="button" tone="ghost" onClick={backToDetail} aria-label="Volver al detalle">
          {/* GAP-ICON: ArrowLeftIcon -> sh-arrow-right */}
          <Icon name="sh-arrow-right" size={16} className="ex-protocol-chevron-back" />
        </Button>
      </PageActions>

      {isPending ? (
        <Card title="Editar protocolo" subtitle="Edita libremente cualquier campo del expediente.">
          <Stack gap={3} aria-busy="true">
            <Skeleton width="33%" height="var(--space-4)" />
            <Skeleton width="66%" height="var(--space-4)" />
            <Skeleton width="50%" height="var(--space-4)" />
          </Stack>
        </Card>
      ) : isError ? (
        <Stack align="start" gap={4}>
          <Alert tone="error">{getProtocolErrorMessage(error)}</Alert>
          <Button type="button" tone="ghost" onClick={backToDetail}>
            Volver al detalle
          </Button>
        </Stack>
      ) : !isObserved ? (
        <Card title={`Editar protocolo${protocol ? ` ${protocol.expedientNumber}` : ''}`}
          subtitle="Edita libremente cualquier campo del expediente.">
          <Stack align="start" gap={4}>
            {/* hrl-nativo: explicación de la regla de corrección sin primitivo tipográfico en el kit. */}
            <p className="ex-protocol-step-description">
              Solo se puede corregir un protocolo que esté observado por el Comité de Investigación Científica (CIC) o el Comité de Ética en Investigación.
            </p>
            <Button type="button" tone="ghost" onClick={backToDetail}>
              Volver al detalle
            </Button>
          </Stack>
        </Card>
      ) : !canCorrect ? (
        <Card title="Sin acceso a la corrección" subtitle="La observación pertenece a otro comité.">
          <Button type="button" tone="ghost" onClick={backToDetail}>Volver al detalle</Button>
        </Card>
      ) : (
        <ProtocolEditForm protocol={protocol} draft={draft} committee={committee} />
      )}
    </Stack>
  )
}

function ProtocolEditForm({
  protocol,
  draft,
  committee,
}: {
  protocol: Protocol
  committee: boolean
  draft: ProtocolCorrectionDraft | undefined
}): JSX.Element {
  const navigate = useNavigate()
  const { methods } = useProtocolCorrectionForm(protocol, draft?.values)
  const comment = draft?.values.correctionComment ?? ''
  const [formError, setFormError] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)
  const currentStep = EDIT_STEPS[stepIndex]
  const goToStep = (index: number) => setStepIndex(Math.max(0, Math.min(index, EDIT_STEPS.length - 1)))

  const onValid = () => {
    const values = { ...methods.getValues(), correctionComment: comment }
    navigate(protocolDetailPath(protocol.id, committee), {
      replace: true,
      state: { correctionDraft: { values, observationId: draft?.observationId } },
    })
  }

  const onInvalid: SubmitErrorHandler<ProtocolCorrectionFormValues> = (errors) => {
    setFormError('Revisa los campos marcados antes de guardar.')
    // Mostrar el primer campo inválido aunque pertenezca a un paso oculto.
    const index = EDIT_STEPS.findIndex((step) => editStepFields(step.id).some((field) => errors[field]))
    if (index >= 0) {
      goToStep(index)
      const field = editStepFields(EDIT_STEPS[index].id).find((name) => errors[name])
      let focusField: Path<ProtocolCorrectionFormValues> | undefined = field
      if (field === 'attachedDocuments') {
        const documentErrors = errors.attachedDocuments
        const documentIndex = Array.isArray(documentErrors)
          ? documentErrors.findIndex((error) => error?.value !== undefined)
          : -1
        focusField = documentIndex >= 0 ? `attachedDocuments.${documentIndex}.value` : undefined
      }
      if (focusField) {
        const name = focusField
        requestAnimationFrame(() => methods.setFocus(name))
      }
    }
  }

  const saveAndReturn = async () => {
    setFormError(null)
    await methods.handleSubmit(onValid, onInvalid)()
  }

  const cancel = () => {
    if (draft) {
      navigate(protocolDetailPath(protocol.id, committee), { replace: true, state: { correctionDraft: draft } })
      return
    }
    navigate(protocolDetailPath(protocol.id, committee), { replace: true })
  }

  return (
    <ProtocolEditingContext.Provider value>
    <FormProvider {...methods}>
      {/* hrl-nativo: formulario de react-hook-form que conserva el borrador de corrección. */}
      <form onSubmit={(e) => e.preventDefault()} noValidate className="ex-protocol-wizard-form">
        <Card title={`Editar protocolo ${protocol.expedientNumber}`}
          subtitle="Edita libremente cualquier campo del expediente.">
          <Steps label="Pasos de la edición" active={currentStep.id}
            steps={EDIT_STEPS.map((step, index) => ({
              key: step.id, title: step.label,
              status: editStepFields(step.id).some((field) => methods.formState.errors[field])
                ? 'error' : index === stepIndex ? 'partial' : 'ok',
            }))}
            onChange={(id) => {
              const index = EDIT_STEPS.findIndex((step) => step.id === id)
              if (index >= 0) goToStep(index)
            }} />
        </Card>

        <Alert tone="info">
          Los cambios aún no se envían: al guardar volverás a la corrección, donde los confirmas junto con tu comentario.
        </Alert>

        {EDIT_STEPS.map(({ id, label, Component }, index) => (
          // hrl-nativo: hidden mantiene montados los campos y efectos originales al navegar por los pasos.
          <div key={id} hidden={index !== stepIndex}>
            <Card title={label}><Component /></Card>
          </div>
        ))}

        {formError && <Alert tone="error">{formError}</Alert>}

        <Stack direction="row" align="center" justify="between" gap={3} wrap>
          <Button type="button" tone="ghost" onClick={() => goToStep(stepIndex - 1)} disabled={stepIndex === 0}>
            {/* GAP-ICON: CaretLeftIcon -> sh-chevron */}
            <Icon name="sh-chevron" size={16} className="ex-protocol-chevron-back" />
            Anterior
          </Button>
          <Stack direction="row" align="center" gap={2} wrap>
            <Button type="button" tone="ghost" onClick={cancel}>
              Cancelar
            </Button>
            {stepIndex < EDIT_STEPS.length - 1 && (
              <Button type="button" tone="ghost" onClick={() => goToStep(stepIndex + 1)}>
                Siguiente <Icon name="sh-chevron" size={16} />
              </Button>
            )}
            <Button type="button" loading={methods.formState.isSubmitting} onClick={saveAndReturn}>
              Guardar y volver
            </Button>
          </Stack>
        </Stack>
      </form>
    </FormProvider>
    </ProtocolEditingContext.Provider>
  )
}
