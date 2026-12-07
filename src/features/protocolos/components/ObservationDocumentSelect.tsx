import { Stack } from '@hrl/core-ui'
import type { ObservationLink } from './observation-document-link'

const CONTROL_CLASS = 'ex-protocolo-observations__document-select'
const LABEL_CLASS = 'ex-protocolo-observations__document-label'

/** Selector controlado del documento relacionado con una observación. */
export function ObservationDocumentSelect({
  id,
  value,
  onChange,
  documents,
  loading = false,
  disabled = false,
}: {
  id: string
  value: ObservationLink
  onChange: (link: ObservationLink) => void
  documents: { id: string; label: string }[]
  loading?: boolean
  disabled?: boolean
}) {
  const selectValue = value.mode === 'EXISTING' && value.fileId ? `FILE:${value.fileId}` : value.mode

  function change(next: string) {
    if (next === 'NEW') onChange({ mode: 'NEW', fileId: '' })
    else if (next.startsWith('FILE:')) onChange({ mode: 'EXISTING', fileId: next.slice('FILE:'.length) })
    else onChange({ mode: 'GENERAL', fileId: '' })
  }

  return <Stack className="ex-protocolo-observations__document-field">
    {/* hrl-nativo: el label conserva htmlFor para el id del select. */}
    <label htmlFor={id} className={LABEL_CLASS}>Documento relacionado</label>
    {/* hrl-nativo: Input no reenvía id; se conservan el vínculo con label y los optgroup. */}
    <select id={id} className={CONTROL_CLASS} value={selectValue} disabled={disabled || loading}
      onChange={(event) => change(event.target.value)}>
      <option value="GENERAL">General (sin documento)</option>
      <option value="NEW">Requiere documento nuevo</option>
      {documents.length > 0 && <optgroup label="Documento existente">
        {documents.map((document) => <option key={document.id} value={`FILE:${document.id}`}>{document.label}</option>)}
      </optgroup>}
    </select>
    {loading ? <p className="ex-protocolo-observations__hint">Cargando documentos…</p>
      : documents.length === 0 ? <p className="ex-protocolo-observations__hint">El protocolo no tiene documentos vigentes para vincular.</p> : null}
  </Stack>
}
