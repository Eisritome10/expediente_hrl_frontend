import { Stack } from '@hrl/core-ui'
import { Combobox } from '@/components/shared/Combobox'
import type { RepeatableDocument } from './document-repeat'
import { GENERAL_LINK, type ObservationLink } from './observation-document-link'
import { RequestedDocumentsEditor } from './review-wizard/RequestedDocumentsEditor'
import { ReviewRequestCard } from './review-wizard/ReviewRequestCard'

const HINT_CLASS = 'ex-protocolo-observations__hint'

/**
 * Selector controlado del documento relacionado con una observación, con el mismo
 * patrón del dictado: dos tarjetas excluyentes (documento existente / documento nuevo).
 */
export function ObservationDocumentSelect({
  id,
  value,
  onChange,
  documents,
  loading = false,
  disabled = false,
  nameError = null,
  existing = [],
  pendingNames = [],
}: {
  id: string
  value: ObservationLink
  onChange: (link: ObservationLink) => void
  documents: { id: string; label: string }[]
  loading?: boolean
  disabled?: boolean
  nameError?: string | null
  existing?: readonly RepeatableDocument[]
  pendingNames?: readonly string[]
}) {
  const isExisting = value.mode === 'EXISTING'
  const isNew = value.mode === 'NEW'
  const documentName = value.mode === 'NEW' ? value.documentName ?? '' : ''
  const selectedLabel = documents.find((document) => document.id === value.fileId)?.label

  function changeMode(mode: 'EXISTING' | 'NEW', checked: boolean) {
    if (!checked) {
      onChange(GENERAL_LINK)
      return
    }
    if (mode === 'EXISTING') onChange({ mode: 'EXISTING', fileId: isExisting ? value.fileId : '' })
    else onChange({ mode: 'NEW', fileId: '', ...(documentName ? { documentName } : {}) })
  }

  return <Stack gap={4} className="ex-protocolo-observations__document-field">
    <ReviewRequestCard icon="sh-refresh" title="Modificar documento existente"
      description="El investigador subirá una versión nueva del documento elegido"
      checked={isExisting} onCheckedChange={(checked) => changeMode('EXISTING', checked)}
      summary={selectedLabel ?? 'Sin documento elegido'}
      error={nameError ?? undefined} hasStoredContent={isExisting && Boolean(value.fileId)}>
      <label className="ex-form-label" htmlFor={id}>
        Documento a modificar<span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
      </label>
      <Combobox id={id} label="Documento a modificar" options={documents}
        value={isExisting ? value.fileId : ''}
        onChange={(fileId) => onChange(fileId ? { mode: 'EXISTING', fileId } : GENERAL_LINK)}
        loading={loading} disabled={disabled} aria-required="true"
        emptyMessage="El protocolo no tiene documentos vigentes para vincular." />
      {loading ? <p className={HINT_CLASS}>Cargando documentos…</p>
        : documents.length === 0 ? <p className={HINT_CLASS}>El protocolo no tiene documentos vigentes para vincular.</p> : null}
    </ReviewRequestCard>
    <ReviewRequestCard icon="sh-plus" title="Agregar documento nuevo"
      description="Nombra el documento que el investigador debe subir"
      checked={isNew} onCheckedChange={(checked) => changeMode('NEW', checked)}
      summary={documentName || 'Documento nuevo'}
      error={nameError ?? undefined} hasStoredContent={isNew && Boolean(documentName)}>
      <label className="ex-form-label" htmlFor={`${id}-new`}>
        Documento a agregar<span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
      </label>
      <RequestedDocumentsEditor id={`${id}-new`} value={documentName ? [documentName] : []}
        onChange={(list) => onChange({ mode: 'NEW', fileId: '', ...(list[0] ? { documentName: list[0] } : {}) })}
        suggestions={[]} showError={Boolean(nameError)} disabled={disabled} maxItems={1} required
        existing={existing} pendingNames={pendingNames} />
    </ReviewRequestCard>
  </Stack>
}
