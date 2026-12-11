import { useMemo, useState, type ComponentType, type JSX } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { FormProvider, type Path, type SubmitErrorHandler } from 'react-hook-form'
import { Alert, Button, Icon, Skeleton, Stack } from '@hrl/core-ui'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormStepper } from '@/components/shared/form-stepper'
import { useAuth } from '@/hooks/useAuth'
import { notify } from '@/lib/notify'
import { useProtocolCorrectionForm } from '@/features/protocolos/hooks/useProtocolCorrectionForm'
import { useEditProtocol, useProtocol } from '@/features/protocolos/hooks/useProtocols'
import {
  protocolDetailPath,
  readCorrectionDraft,
  type ProtocolCorrectionDraft,
} from '@/features/protocolos/components/protocol-correction-draft'
import { toEditProtocolInput } from '@/features/protocolos/components/protocol-correction-payload'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { protocolEditBlock } from '@/features/protocolos/components/protocol-edit-access'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { DocumentacionStep } from '@/features/protocolos/components/steps/DocumentacionStep'
import { EquipoInstitucionStep } from '@/features/protocolos/components/steps/EquipoInstitucionStep'
import { PagoTecnicasStep } from '@/features/protocolos/components/steps/PagoTecnicasStep'
import { ExpedienteStep } from '@/features/protocolos/components/steps/ExpedienteStep'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'
import { protocolStepFields } from '@/features/protocolos/schemas/protocol.schema'
import type { Protocol } from '@/types/entities'

interface EditStep {
  id: string
  label: string
  fields: (keyof ProtocolCorrectionFormValues)[]
  Component: ComponentType
}

type EditMode = 'edit' | 'correction'

const EDIT_STEPS: EditStep[] = [
  { id: 'expediente', label: 'Expediente y líneas', fields: protocolStepFields.expediente, Component: ExpedienteStep },
  { id: 'equipoInstitucion', label: 'Equipo e institución', fields: protocolStepFields.equipoInstitucion, Component: EquipoInstitucionStep },
  { id: 'pagoTecnicas', label: 'Pago y Técnicas e Instrumentos', fields: protocolStepFields.pagoTecnicas, Component: PagoTecnicasStep },
  {
    id: 'documentos', label: 'Documentos adjuntados',
    fields: ['ethicsCertificateId', 'ethicsCertificateDate', 'departmentDirectedPermission', ...protocolStepFields.documentos],
    Component: DocumentacionStep,
  },
]

const CONSTANCIA_STEP: EditStep = {
  id: 'constancia',
  label: 'Constancia ética (histórica)',
  fields: ['ethicsCertificateId', 'ethicsCertificateDate'],
  Component: EthicsCertificateEditStep,
}

function EthicsCertificateEditStep(): JSX.Element {
  return <DocumentacionStep showAttachments={false} />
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
  const editBlock = protocol ? protocolEditBlock(roles, protocol.status, protocol.currentCommittee) : null

  const backToDetail = () => navigate(protocolDetailPath(id ?? '', committee), { replace: true })

  if (!isPending && !isError && draft && isObserved && canCorrect) {
    return <ProtocolEditForm protocol={protocol} draft={draft} committee={committee} mode="correction" />
  }

  if (!isPending && !isError && !draft && protocol && editBlock === null) {
    return <ProtocolEditForm protocol={protocol} draft={undefined} committee={committee} mode="edit" />
  }

  return (
    <FocusLayout breadcrumbs={committee
      ? [{ label: 'Protocolos del comité', to: '/comite/protocolos' }, { label: 'Detalle' }]
      : [{ label: 'Protocolos', to: '/protocolos' }, { label: 'Detalle' }]}
      onExit={backToDetail}>
      {isPending ? (
        <Stack data-slot="protocol-edit-loading" gap={4} className="ex-wizard-edit" aria-busy="true">
          <h1 data-slot="protocol-edit-title" className="ex-wizard-edit__title">Editar protocolo</h1>
          <p data-slot="protocol-edit-help" className="ex-wizard-edit__help">
            {draft ? 'Prepara las correcciones de los documentos y datos del expediente.' : 'Modifica los datos del expediente.'}
          </p>
          <Skeleton height="var(--space-4)" width="33.333%" />
          <Skeleton height="var(--space-4)" width="66.667%" />
          <Skeleton height="var(--space-4)" width="50%" />
        </Stack>
      ) : isError ? (
        <Stack data-slot="protocol-edit-error" gap={4} align="start" className="ex-wizard-edit">
          <Alert tone="error">{getProtocolErrorMessage(error)}</Alert>
          <Button data-slot="button" className="ex-wizard-action" type="button" tone="plain" onClick={backToDetail}>
            Volver al detalle
          </Button>
        </Stack>
      ) : draft ? (
        !isObserved ? (
          <Stack data-slot="protocol-edit-unobserved" gap={4} className="ex-wizard-edit">
            <h1 data-slot="protocol-edit-title" className="ex-wizard-edit__title">
              Editar protocolo{protocol ? <> <span data-slot="protocol-edit-expedient" className="ex-wizard-code">{protocol.expedientNumber}</span></> : ''}
            </h1>
            <p data-slot="protocol-edit-help" className="ex-wizard-edit__help">Prepara las correcciones de los documentos y datos del expediente.</p>
            <p data-slot="protocol-edit-rule" className="ex-wizard-edit__rule">
              Solo se puede corregir un protocolo que esté observado por el Comité de Investigación Científica (CIC) o el Comité de Ética en Investigación.
            </p>
            <Button data-slot="button" className="ex-wizard-action" type="button" tone="plain" onClick={backToDetail}>
              Volver al detalle
            </Button>
          </Stack>
        ) : (
          <Stack data-slot="protocol-edit-forbidden" gap={4} className="ex-wizard-edit">
            <h1 data-slot="protocol-edit-title" className="ex-wizard-edit__title">Sin acceso a la corrección</h1>
            <p data-slot="protocol-edit-help" className="ex-wizard-edit__help">La observación pertenece a otro comité.</p>
            <Button data-slot="button" className="ex-wizard-action" type="button" tone="plain" onClick={backToDetail}>Volver al detalle</Button>
          </Stack>
        )
      ) : editBlock === 'FINALIZED' ? (
        <Stack data-slot="protocol-edit-unobserved" gap={4} className="ex-wizard-edit">
          <h1 data-slot="protocol-edit-title" className="ex-wizard-edit__title">
            Editar protocolo{protocol ? <> <span data-slot="protocol-edit-expedient" className="ex-wizard-code">{protocol.expedientNumber}</span></> : ''}
          </h1>
          <p data-slot="protocol-edit-help" className="ex-wizard-edit__help">Un protocolo finalizado no se puede editar.</p>
          <Button data-slot="button" className="ex-wizard-action" type="button" tone="plain" onClick={backToDetail}>
            Volver al detalle
          </Button>
        </Stack>
      ) : (
        <Stack data-slot="protocol-edit-forbidden" gap={4} className="ex-wizard-edit">
          <h1 data-slot="protocol-edit-title" className="ex-wizard-edit__title">Sin acceso a la edición</h1>
          <p data-slot="protocol-edit-help" className="ex-wizard-edit__help">El protocolo está en la etapa de otro comité.</p>
          <Button data-slot="button" className="ex-wizard-action" type="button" tone="plain" onClick={backToDetail}>Volver al detalle</Button>
        </Stack>
      )}
    </FocusLayout>
  )
}

function ProtocolEditForm({
  protocol,
  draft,
  committee,
  mode,
}: {
  protocol: Protocol
  committee: boolean
  draft: ProtocolCorrectionDraft | undefined
  mode: EditMode
}): JSX.Element {
  const navigate = useNavigate()
  const { methods, schema, initial, initialModalityFee, modalityFeeOf } = useProtocolCorrectionForm(protocol, draft?.values)
  const editMutation = useEditProtocol()
  const comment = draft?.values.correctionComment ?? ''
  const [formError, setFormError] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [exitOpen, setExitOpen] = useState(false)
  const isDirty = methods.formState.isDirty
  const steps = useMemo<EditStep[]>(
    () => mode === 'edit'
      ? [...EDIT_STEPS.slice(0, 3), ...(protocol.hasEthicsCertificate ? [CONSTANCIA_STEP] : [])]
      : EDIT_STEPS,
    [mode, protocol.hasEthicsCertificate],
  )
  const currentStep = steps[stepIndex]
  const validation = schema.safeParse(methods.getValues())
  const goToStep = (index: number) => setStepIndex(Math.max(0, Math.min(index, steps.length - 1)))

  const onValid = async (validatedValues: ProtocolCorrectionFormValues) => {
    if (mode === 'edit') {
      const payload = toEditProtocolInput({ values: validatedValues, initial, modalityFee: modalityFeeOf(validatedValues.modalityId), initialModalityFee })
      if (Object.keys(payload).length === 0) {
        navigate(protocolDetailPath(protocol.id, committee), { replace: true })
        return
      }
      try {
        await editMutation.mutateAsync({ id: protocol.id, payload })
        notify.success('Protocolo actualizado.')
        navigate(protocolDetailPath(protocol.id, committee), { replace: true })
      } catch (error) {
        setFormError(getProtocolErrorMessage(error))
      }
      return
    }
    const values = { ...validatedValues, correctionComment: comment }
    navigate(`${protocolDetailPath(protocol.id, committee)}/subsanar${draft?.observationId ? `?observacion=${draft.observationId}` : ''}`, {
      replace: true,
      state: { correctionDraft: { values, observationId: draft?.observationId } },
    })
  }

  const onInvalid: SubmitErrorHandler<ProtocolCorrectionFormValues> = (errors) => {
    setFormError('Revisa los campos marcados antes de guardar.')
    // Mostrar el primer campo inválido aunque pertenezca a un paso oculto.
    const index = steps.findIndex((step) => step.fields.some((field) => errors[field]))
    if (index >= 0) {
      goToStep(index)
      const field = steps[index].fields.find((name) => errors[name])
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
      navigate(`${protocolDetailPath(protocol.id, committee)}/subsanar${draft.observationId ? `?observacion=${draft.observationId}` : ''}`, { replace: true, state: { correctionDraft: draft } })
      return
    }
    navigate(protocolDetailPath(protocol.id, committee), { replace: true })
  }

  return (
    <ProtocolEditingContext.Provider value>
      <FormProvider {...methods}>
        <FocusLayout
          breadcrumbs={committee
            ? [{ label: 'Protocolos del comité', to: '/comite/protocolos' }, { label: 'Detalle' }]
            : [{ label: 'Protocolos', to: '/protocolos' }, { label: 'Detalle' }]}
          onExit={() => { if (isDirty) setExitOpen(true); else cancel() }}
          aside={<FormStepper
            label="Pasos de la edición"
            activeId={currentStep.id}
            steps={steps.map((step, index) => {
              return {
                id: step.id, label: step.label,
                state: step.fields.some((field) => methods.formState.errors[field])
                  ? 'error' : index === stepIndex ? 'current'
                    : !validation.success && validation.error.issues.some((issue) =>
                        issue.path.length === 0 || step.fields.some((field) => field === issue.path[0]))
                        ? 'incomplete' : 'complete',
              }
            })}
            onSelect={(id) => {
              const index = steps.findIndex((step) => step.id === id)
              if (index >= 0) goToStep(index)
            }}
          />}
          footer={
            <Stack direction="row" wrap align="center" justify="center" gap={2} data-slot="protocol-edit-actions" className="ex-wizard-edit__actions">
              <Button data-slot="button" type="button" tone="ghost" onClick={() => goToStep(stepIndex - 1)} disabled={stepIndex === 0} className="ex-wizard-edit__previous">
                <Icon name="sh-chevron" className="ex-icon--back" />
                Anterior
              </Button>
              <div data-slot="protocol-edit-save-actions" className="ex-wizard-edit__save-actions">
                {stepIndex < steps.length - 1 && (
                  <Button data-slot="button" type="button" tone="plain" onClick={() => goToStep(stepIndex + 1)}>
                    Siguiente <Icon name="sh-chevron" />
                  </Button>
                )}
                <Button
                  data-slot="button"
                  type="button"
                  loading={methods.formState.isSubmitting}
                  loadingText={mode === 'edit' ? 'Guardando…' : 'Guardar y volver'}
                  onClick={saveAndReturn}
                >
                  {mode === 'edit' ? 'Guardar cambios' : 'Guardar y volver'}
                </Button>
              </div>
            </Stack>
          }
        >
          <form data-slot="protocol-edit-form" onSubmit={(e) => e.preventDefault()} noValidate className="ex-wizard-edit ex-wizard-edit__form">
            <Stack gap={1} data-slot="protocol-edit-heading">
              <h1 data-slot="protocol-edit-title" className="ex-wizard-edit__title">
                {mode === 'edit' ? 'Editar protocolo' : 'Corregir documentos y datos'} <span data-slot="protocol-edit-expedient" className="ex-wizard-code">{protocol.expedientNumber}</span>
              </h1>
              <p data-slot="protocol-edit-help" className="ex-wizard-edit__help">
                {mode === 'edit'
                  ? 'Modifica los datos del expediente. El estado del protocolo no cambia.'
                  : 'Prepara las correcciones de los documentos y datos del expediente.'}
              </p>
            </Stack>
            {mode === 'edit' ? (
              <Alert tone="info">
                Los cambios se guardan directamente en el protocolo y quedan registrados en el Historial como «Edición del comité». Los archivos no se editan aquí: para cambiar un documento usa «Actualizar versión» o «Agregar documento» en «Archivos del protocolo» del detalle.
              </Alert>
            ) : (
              <Alert tone="info">
                Los cambios aún no se envían: «Guardar y volver» abre el asistente de subsanación con tu comentario y los datos del protocolo. Revisa los cambios en el paso Datos; solo se envían los campos modificados.
              </Alert>
            )}

            {steps.map(({ id, label, Component }, index) => (
              <div key={id} hidden={index !== stepIndex}>
                <h2 data-slot="protocol-edit-step-title" className="ex-wizard-edit__step-title">{label}</h2>
                <Component />
              </div>
            ))}

            {formError && <FormAlert>{formError}</FormAlert>}
          </form>
          <ConfirmDialog
            open={exitOpen}
            onClose={() => setExitOpen(false)}
            onConfirm={cancel}
            title="Salir sin guardar"
            description="Los cambios de esta edición se perderán."
            confirmLabel="Salir"
          />
        </FocusLayout>
      </FormProvider>
    </ProtocolEditingContext.Provider>
  )
}
