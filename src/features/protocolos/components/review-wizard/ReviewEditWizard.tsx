import { effectiveObservationStatus } from '../protocol-observation-state.ts'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Icon, Stack } from '@hrl/core-ui'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { FormStepper } from '@/components/shared/form-stepper'
import { FormAlert } from '@/components/shared/FormAlert'
import { WizardFooter } from '@/components/shared/WizardFooter'
import { useObservationTypes } from '@/hooks/useObservationTypes'
import { downloadProtocolFile } from '@/api/protocol-files'
import { useUpdateProtocolReview } from '@/features/protocolos/hooks/useProtocolReviews'
import type { ReviewWizardSource } from '@/features/protocolos/hooks/useReviewWizardSource'
import { changedObservationGroups, validateEditNote, type EditableReview, type EditableObservationGroup } from '../protocol-review-edit'
import { editObservationDraft, initialReviewEditModel, reviewEditHasChanges, reviewEditStepError } from '../review-wizard-edit-model'
import { REVIEW_STEP_LABELS, REVIEW_STEP_ORDER, nextReviewStep, prevReviewStep, reviewShortcut, reviewStepForErrorCode } from '../review-wizard-steps'
import type { ReviewStepId } from '../review-wizard-steps'
import { getProtocolErrorMessage } from '../protocol-error-messages'
import { validateProtocolFile } from '../protocol-file-rules'
import { GENERAL_LINK, linksEqual } from '../observation-document-link'
import { documentNameKey } from '../document-name-key'
import { blockedNameMessage, blockedNameReason, requestedDocumentsCapacity, requestedDocumentsCapacityMessage, PROTOCOL_DOCUMENTS_MAX } from '../review-wizard-model'
import { ObservationDocumentSelect } from '../ObservationDocumentSelect'
import { SingleFileSlot } from '../SingleFileSlot'
import { ObservationChangeSummary } from '../ObservationChangeSummary'
import { mergeObservationGroups } from '../observation-merge'
import { ReviewObservationsStep } from './ReviewObservationsStep'
import { ReviewRequestSummary } from './ReviewRequestSummary'
import { ReviewWizardExitDialog } from './ReviewWizardExitDialog'
import { ApiError } from '@/types/common'

/** Miga raíz del asistente: el comité usa «Protocolos del comité», como la evaluación. */
const protocolsCrumbLabel = (path: string): string => path.startsWith('/comite') ? 'Protocolos del comité' : 'Protocolos'

export function ReviewEditWizard({ source, review }: { source: ReviewWizardSource; review: EditableReview }) {
  const navigate = useNavigate()
  const types = useObservationTypes(review.committee)
  const update = useUpdateProtocolReview(source.protocolId)
  const [initial] = useState(() => initialReviewEditModel(review))
  const [observations, setObservations] = useState(initial.observations)
  const [editNote, setEditNote] = useState(initial.editNote)
  const [file, setFile] = useState<File | null>(null)
  const [step, setStep] = useState<ReviewStepId>('observations')
  const [errorStep, setErrorStep] = useState<ReviewStepId | null>(null)
  const showErrors = errorStep === step
  const [error, setError] = useState<string | null>(null)
  const [exitTo, setExitTo] = useState<string | null>(null)
  const sending = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const busy = update.isPending
  const locked = busy || exitTo !== null
  const changed = changedObservationGroups(initial.observations, observations)
  const dirty = reviewEditHasChanges(initial.observations, observations, file) || editNote !== ''
  const validationContext = { initial: initial.observations, blocklist: source.blocklist }
  const pendingNames = [
    ...source.pendingRequests.map((request) => request.name),
    ...observations.flatMap((observation) => !observation.grouped && observation.link?.mode === 'NEW' && observation.link.documentName
      ? [observation.link.documentName]
      : []),
  ]
  const drafts = observations.map((observation) => editObservationDraft(observation, review))
  const resolved = review.observations.filter((observation) => effectiveObservationStatus(observation) !== 'CREATED')
  const resolvedGroups = mergeObservationGroups(resolved)
  const patch = (id: string, changes: Partial<EditableObservationGroup>) => setObservations((current) => current.map((item) => item.id === id ? { ...item, ...changes, id: item.id } : item))
  const typeName = (id: string) => types.data?.find((type) => type.id === id)?.name ?? review.observations.find((item) => item.type?.id === id)?.type?.name ?? 'Sin tipo'
  const linkLabel = (observation: EditableObservationGroup) => observation.link?.mode === 'EXISTING' ? source.documents.find((document) => document.id === observation.link?.fileId)?.label ?? 'Documento no disponible' : observation.link?.mode === 'NEW' ? observation.link.documentName ? `Requiere documento nuevo: ${observation.link.documentName}` : 'Requiere documento nuevo' : 'General'
  const initialLink = (observation: EditableObservationGroup) => initial.observations.find((item) => item.id === observation.id)?.link ?? GENERAL_LINK
  /**
   * Motivos que no dependen del campo vacío (nombre bloqueado o repetido): se muestran siempre,
   * porque el botón principal queda deshabilitado mientras existan.
   */
  const requestBlocker = (observation: EditableObservationGroup): string | null => {
    const link = observation.link ?? GENERAL_LINK
    const original = initialLink(observation)
    if (observation.grouped || link.mode !== 'NEW' || linksEqual(link, original)) return null
    const name = link.documentName ?? ''
    const key = documentNameKey(name)
    if (!key) return null
    const reason = blockedNameReason(name, source.blocklist)
    if (reason) return blockedNameMessage(reason, name)
    const duplicated = observations.some((other) => other.id !== observation.id && !other.grouped
      && other.link?.mode === 'NEW' && documentNameKey(other.link.documentName ?? '') === key)
    if (duplicated) return 'Ya solicitaste un documento con ese nombre.'
    if (original.mode !== 'NEW') {
      const newLinks = observations.filter((item) => !item.grouped && item.link?.mode === 'NEW' && initialLink(item).mode !== 'NEW').length
      const capacity = requestedDocumentsCapacity({
        existing: source.existing.length,
        pending: source.pendingRequests.length,
        requested: newLinks,
      })
      if (capacity.exceeds) return `No puedes superar ${PROTOCOL_DOCUMENTS_MAX} adjuntos. ${requestedDocumentsCapacityMessage(capacity)}`
    }
    return null
  }
  const requestError = (observation: EditableObservationGroup): string | null => {
    const blocker = requestBlocker(observation)
    if (blocker) return blocker
    if (!showErrors) return null
    return reviewEditStepError('requests', [observation], editNote, validationContext)
  }
  const noteError = showErrors ? validateEditNote(editNote) : null
  const stepIssue = (target: ReviewStepId) => {
    const base = reviewEditStepError(target, observations, editNote, validationContext)
    if (base) return base
    if (target === 'requests' || target === 'summary') return observations.map(requestBlocker).find((blocker) => blocker !== null) ?? null
    return null
  }
  const exit = (path = source.detailPath) => {
    if (sending.current) return
    if (dirty) setExitTo(path)
    else navigate(path)
  }
  useEffect(() => {
    if (!dirty) return
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [dirty])
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
    heading.current?.closest('main')?.scrollTo({ top: 0, behavior: 'instant' })
  }, [step])
  const goTo = (next: ReviewStepId) => {
    if (locked) return
    if (REVIEW_STEP_ORDER.indexOf(next) > REVIEW_STEP_ORDER.indexOf(step)) {
      const issue = reviewEditStepError(step, observations, editNote, validationContext)
      if (issue) { setErrorStep(step); setError(null); return }
    }
    setError(null)
    setErrorStep(null)
    setStep(next)
  }
  const save = async () => {
    if (sending.current) return
    setError(null)
    for (const current of REVIEW_STEP_ORDER) {
      const issue = reviewEditStepError(current, observations, editNote, validationContext)
      if (issue) { setStep(current); setErrorStep(current); setError(null); return }
    }
    if (!reviewEditHasChanges(initial.observations, observations, file)) { setError('No hay cambios para guardar.'); return }
    if (file) {
      const issue = validateProtocolFile(file, 'attachment')
      if (issue) { setStep('report'); setError(issue); return }
    }
    sending.current = true
    try {
      await update.mutateAsync({ reviewId: review.id, payload: { observations: changed, editNote: editNote.trim() }, file })
      navigate(source.detailPath)
    } catch (failure) {
      setError(getProtocolErrorMessage(failure))
      const target = reviewStepForErrorCode(failure instanceof ApiError ? failure.body?.code : undefined)
      if (target) { setStep(target); setErrorStep(target) }
    } finally { sending.current = false }
  }
  const previous = prevReviewStep(step)
  const next = nextReviewStep(step)
  return <FocusLayout breadcrumbs={[{ label: protocolsCrumbLabel(source.detailPath), to: source.detailPath.startsWith('/comite/') ? '/comite/protocolos' : '/protocolos' }, { label: `Protocolo ${source.expedientNumber}`, to: source.detailPath }, { label: 'Editar dictamen' }]}
    onNavigateCrumb={exit} onExit={() => exit()} exitDisabled={locked}
    aside={<FormStepper label="Pasos de la edición del dictamen" activeId={step} steps={REVIEW_STEP_ORDER.map((id) => ({ id, label: REVIEW_STEP_LABELS[id], state: id === step ? 'current' : 'pending', disabled: locked }))} onSelect={(id) => { const target = REVIEW_STEP_ORDER.find((item) => item === id); if (target) goTo(target) }} />}
    footer={<WizardFooter onPrevious={previous ? () => goTo(previous) : undefined} previousDisabled={locked}>
      {next && <Button type="button" tone="cta" disabled={locked || stepIssue(step) !== null} onClick={() => goTo(next)}>Continuar: {REVIEW_STEP_LABELS[next]}<Icon name="sh-chevron" /></Button>}
      {step === 'summary' && <Button type="button" tone="cta" loading={busy} loadingText="Guardar cambios" disabled={locked || types.isPending || types.isError || REVIEW_STEP_ORDER.some((target) => stepIssue(target) !== null)} onClick={() => void save()}>Guardar cambios</Button>}
    </WizardFooter>}>
    <form noValidate className="ex-review-page__form ex-review-edit" onSubmit={(event) => event.preventDefault()} onKeyDown={(event) => {
      const shortcut = reviewShortcut(event)
      if (!shortcut) return
      event.preventDefault()
      if (locked) return
      if (shortcut === 'next' && next) goTo(next)
      if (shortcut === 'prev' && previous) goTo(previous)
    }}>
      <h1 className="ex-review-page__title">Editar dictamen</h1>
      <p className="ex-review-note">Comité {review.committee}</p>
      <p role="status" className="ex-protocolo-sr-only">Paso {REVIEW_STEP_ORDER.indexOf(step) + 1} de 4</p>
      <h2 ref={heading} tabIndex={-1} className="ex-review-page__title">{REVIEW_STEP_LABELS[step]}</h2>
      {types.isError && <FormAlert>No se pudieron cargar los tipos de observación. <Button type="button" tone="ghost" className="ex-review-action" onClick={() => void types.refetch()}>Reintentar</Button></FormAlert>}
      <fieldset disabled={locked || types.isPending || types.isError} inert={locked} className="ex-review-page__fieldset">
        {step === 'observations' && <>
          <ReviewObservationsStep committee={review.committee} observations={drafts} observationTypes={types.data ?? []} expandedCount={observations.reduce((count, item) => count + item.memberIds.length, 0)} showErrors={showErrors} onUpdate={(key, changes) => patch(key, { ...(changes.typeId !== undefined ? { typeId: changes.typeId } : {}), ...(changes.text !== undefined ? { text: changes.text } : {}) })} />
          {resolved.length > 0 && <Stack as="section" gap={3} aria-label="Observaciones subsanadas">
            <p>{resolved.length} observaciones en revisión o corregidas se muestran solo para consulta.</p>
            {resolvedGroups.map((item, index) => <Stack key={item.id ?? index} gap={2} className="ex-review-edit__observation"><p className="ex-review-edit__heading">{item.type?.name ?? 'General'}</p><p className="ex-review-edit__description">{item.baseText}</p><ObservationChangeSummary audience="staff" merged={item} /></Stack>)}
          </Stack>}
        </>}
        {step === 'requests' && observations.map((observation, index) => <Stack as="section" gap={3} key={observation.id} className="ex-review-edit__request">
          <ReviewRequestSummary observation={drafts[index]} typeName={typeName(observation.typeId)} documents={source.documents} onEditObservation={() => goTo('observations')} />
          {observation.grouped ? <p className="ex-review-note">Las solicitudes de documentos de este grupo de {observation.memberIds.length} observaciones ya emitidas se conservan. Solo puedes editar el tipo y la descripción.</p> : <>
            <ObservationDocumentSelect id={`edit-link-${observation.id}`} value={observation.link ?? GENERAL_LINK} documents={source.documents}
              existing={source.existing} pendingNames={pendingNames} nameError={requestError(observation)} onChange={(link) => {
              if (link.mode !== observation.link?.mode) setErrorStep(null)
              patch(observation.id, { link })
            }} />
          </>}
        </Stack>)}
        {step === 'report' && <>
          {source.report && <SingleFileSlot slot="attachment" label="Informe vigente" value={{ kind: 'remote', name: source.report.originalName, sizeBytes: source.report.sizeBytes, load: () => downloadProtocolFile(source.protocolId, source.report!.id, 'staff') }} onFiles={() => {}} />}
          <SingleFileSlot slot="attachment" label={source.report ? 'Reemplazar informe' : 'Informe de observación (opcional)'} description="JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB." limitMessage="Solo se admite un informe." value={file ? { kind: 'local', file } : null} onFiles={([selected]) => {
            const issue = validateProtocolFile(selected, 'attachment')
            setError(issue)
            if (!issue) setFile(selected)
          }} onRemove={() => setFile(null)} />
        </>}
        {step === 'summary' && <Stack as="section" gap={4} aria-label="Resumen de cambios">
          <h3 className="ex-review-edit__heading">Cambios del dictamen</h3>
          {!changed.length && !file && <p>No hay cambios para guardar.</p>}
          {observations.map((observation, index) => {
            const original = initial.observations[index]
            if (!changed.some((item) => observation.memberIds.includes(item.id))) return null
            const fields = [
              { label: 'Tipo', before: typeName(original.typeId), after: typeName(observation.typeId) },
              { label: 'Descripción', before: original.text, after: observation.text.trim() },
              { label: 'Documento', before: linkLabel(original), after: linkLabel(observation) },
            ]
            return <Stack as="section" key={observation.id} gap={2} className="ex-review-edit__observation"><h4 className="ex-review-edit__heading">Observación {index + 1}</h4>{fields.filter((field) => field.before !== field.after).map((field) => <Stack key={field.label} gap={1} className="ex-review-edit__change"><p className="ex-review-edit__heading">{field.label}</p><p>Antes: {field.before}</p><p>Después: {field.after}</p></Stack>)}</Stack>
          })}
          <p className="ex-review-edit__report">Informe: {source.report?.originalName ?? 'Sin informe'}{file && <> → {file.name}</>}</p>
          <label className="ex-form-label" htmlFor="review-edit-note">
            Motivo del cambio (se mostrará al investigador)<span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
          </label>
          {/* hrl-nativo: Input no ofrece textarea ni reenvía sus atributos. */}
          <textarea className="ex-textarea" id="review-edit-note" required aria-required="true" rows={3} maxLength={500} value={editNote} onChange={(event) => setEditNote(event.target.value)} aria-describedby={noteError ? 'review-edit-note-count review-edit-note-error' : 'review-edit-note-count'} aria-invalid={Boolean(noteError)} />
          <p id="review-edit-note-count" className="ex-review-note">{editNote.length}/500</p>
          {noteError && <p id="review-edit-note-error" role="alert" className="ex-review-error">{noteError}</p>}
          <p className="ex-review-summary__notice">Al guardar se notificará por correo al equipo del protocolo. El estado del protocolo no cambia.</p>
        </Stack>}
      </fieldset>
      {error && <FormAlert>{error}</FormAlert>}
    </form>
    {exitTo && <ReviewWizardExitDialog editing saving={busy} error={null} onClose={() => setExitTo(null)} onSave={() => {}} onDiscard={() => navigate(exitTo)} />}
  </FocusLayout>
}
