import { useState, type ComponentType, type JSX } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { FormProvider, type Path, type SubmitErrorHandler } from 'react-hook-form'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormStepper } from '@/components/shared/form-stepper'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolCorrectionForm } from '@/features/protocolos/hooks/useProtocolCorrectionForm'
import { useProtocol } from '@/features/protocolos/hooks/useProtocols'
import {
  protocolDetailPath,
  readCorrectionDraft,
  type ProtocolCorrectionDraft,
} from '@/features/protocolos/components/protocol-correction-draft'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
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

  if (!isPending && !isError && isObserved && canCorrect) {
    return <ProtocolEditForm protocol={protocol} draft={draft} committee={committee} />
  }

  return (
    <FocusLayout breadcrumbs={committee
      ? [{ label: 'Protocolos del comité', to: '/comite/protocolos' }, { label: 'Detalle' }]
      : [{ label: 'Protocolos', to: '/protocolos' }, { label: 'Detalle' }]}
      onExit={backToDetail}>
      {isPending ? (
        <div data-slot="protocol-edit-loading" className="space-y-4" aria-busy="true">
          <h1 data-slot="protocol-edit-title" className="text-[14px] font-semibold">Editar protocolo</h1>
          <p data-slot="protocol-edit-help" className="text-2xs text-muted-foreground">Prepara las correcciones de los documentos y datos del expediente.</p>
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : isError ? (
        <div data-slot="protocol-edit-error" className="flex flex-col items-start gap-4">
          <Alert variant="destructive"><AlertDescription>{getProtocolErrorMessage(error)}</AlertDescription></Alert>
          <Button type="button" variant="ghost" onClick={backToDetail}>
            Volver al detalle
          </Button>
        </div>
      ) : !isObserved ? (
        <div data-slot="protocol-edit-unobserved" className="space-y-4">
          <h1 data-slot="protocol-edit-title" className="text-[14px] font-semibold">
            Editar protocolo{protocol ? <> <span data-slot="protocol-edit-expedient" className="font-mono tabular-nums">{protocol.expedientNumber}</span></> : ''}
          </h1>
          <p data-slot="protocol-edit-help" className="text-2xs text-muted-foreground">Prepara las correcciones de los documentos y datos del expediente.</p>
          <p data-slot="protocol-edit-rule" className="text-sm text-muted-foreground">
            Solo se puede corregir un protocolo que esté observado por el Comité de Investigación Científica (CIC) o el Comité de Ética en Investigación.
          </p>
          <Button type="button" variant="ghost" onClick={backToDetail}>
            Volver al detalle
          </Button>
        </div>
      ) : (
        <div data-slot="protocol-edit-forbidden" className="space-y-4">
          <h1 data-slot="protocol-edit-title" className="text-[14px] font-semibold">Sin acceso a la corrección</h1>
          <p data-slot="protocol-edit-help" className="text-2xs text-muted-foreground">La observación pertenece a otro comité.</p>
          <Button type="button" variant="ghost" onClick={backToDetail}>Volver al detalle</Button>
        </div>
      )}
    </FocusLayout>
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
  const { methods, schema } = useProtocolCorrectionForm(protocol, draft?.values)
  const comment = draft?.values.correctionComment ?? ''
  const [formError, setFormError] = useState<string | null>(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [exitOpen, setExitOpen] = useState(false)
  const isDirty = methods.formState.isDirty
  const currentStep = EDIT_STEPS[stepIndex]
  const validation = schema.safeParse(methods.getValues())
  const goToStep = (index: number) => setStepIndex(Math.max(0, Math.min(index, EDIT_STEPS.length - 1)))

  const onValid = (validatedValues: ProtocolCorrectionFormValues) => {
    const values = { ...validatedValues, correctionComment: comment }
    navigate(`${protocolDetailPath(protocol.id, committee)}/subsanar${draft?.observationId ? `?observacion=${draft.observationId}` : ''}`, {
      replace: true,
      state: { correctionDraft: { values, observationId: draft?.observationId } },
    })
  }

  const onInvalid: SubmitErrorHandler<ProtocolCorrectionFormValues> = (errors) => {
    setFormError('Revisa los campos marcados antes de guardar.')
    // Mostrar el primer campo inválido aunque pertenezca a un paso oculto.
    const index = EDIT_STEPS.findIndex((step) => step.fields.some((field) => errors[field]))
    if (index >= 0) {
      goToStep(index)
      const field = EDIT_STEPS[index].fields.find((name) => errors[name])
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
            steps={EDIT_STEPS.map((step, index) => {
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
              const index = EDIT_STEPS.findIndex((step) => step.id === id)
              if (index >= 0) goToStep(index)
            }}
          />}
          footer={
            <div data-slot="protocol-edit-actions" className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-2 sm:gap-3 [&_button]:gap-1 [&_button]:px-2 [&_button]:text-xs sm:[&_button]:gap-2 sm:[&_button]:px-4 sm:[&_button]:text-sm">
              <Button type="button" variant="outline" onClick={() => goToStep(stepIndex - 1)} disabled={stepIndex === 0} className="bg-warning text-committee-ciei-foreground hover:bg-warning hover:text-committee-ciei-foreground hover:opacity-90">
                <ChevronLeft aria-hidden="true" />
                Anterior
              </Button>
              <div data-slot="protocol-edit-save-actions" className="contents">
                {stepIndex < EDIT_STEPS.length - 1 && (
                  <Button type="button" variant="ghost" onClick={() => goToStep(stepIndex + 1)}>
                    Siguiente <ChevronRight aria-hidden="true" />
                  </Button>
                )}
                <Button type="button" loading={methods.formState.isSubmitting} onClick={saveAndReturn}>
                  Guardar y volver
                </Button>
              </div>
            </div>
          }
        >
          <form data-slot="protocol-edit-form" onSubmit={(e) => e.preventDefault()} noValidate className="space-y-4">
            <div data-slot="protocol-edit-heading" className="space-y-1">
              <h1 data-slot="protocol-edit-title" className="text-[14px] font-semibold">
                Corregir documentos y datos <span data-slot="protocol-edit-expedient" className="font-mono tabular-nums">{protocol.expedientNumber}</span>
              </h1>
              <p data-slot="protocol-edit-help" className="text-2xs text-muted-foreground">Prepara las correcciones de los documentos y datos del expediente.</p>
            </div>
            <Alert role="status" className="bg-info-soft text-info-foreground">
              <AlertDescription className="text-inherit">
                Los cambios aún no se envían: «Guardar y volver» abre el asistente de subsanación con tu comentario y los datos del protocolo. Revisa los cambios en el paso Datos; solo se envían los campos modificados.
              </AlertDescription>
            </Alert>

            {EDIT_STEPS.map(({ id, label, Component }, index) => (
              <div key={id} hidden={index !== stepIndex}>
                <h2 data-slot="protocol-edit-step-title" className="mb-3 text-section font-semibold">{label}</h2>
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
