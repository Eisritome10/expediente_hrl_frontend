import type { ObservationLink } from './observation-document-link'

const CONTROL_CLASS = 'h-auto min-h-11 w-full min-w-0 bg-muted px-3 py-2 text-sm outline-none transition-colors focus:outline-solid focus:outline-2 focus:outline-ring focus:outline-offset-[-2px] disabled:cursor-not-allowed disabled:opacity-50'
const LABEL_CLASS = 'text-xs font-medium'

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

  return <div className="grid min-w-0 gap-1.5">
    <label htmlFor={id} className={LABEL_CLASS}>Documento relacionado</label>
    <select id={id} className={CONTROL_CLASS} value={selectValue} disabled={disabled || loading}
      onChange={(event) => change(event.target.value)}>
      <option value="GENERAL">General (sin documento)</option>
      <option value="NEW">Requiere documento nuevo</option>
      {documents.length > 0 && <optgroup label="Documento existente">
        {documents.map((document) => <option key={document.id} value={`FILE:${document.id}`}>{document.label}</option>)}
      </optgroup>}
    </select>
    {loading ? <p className="m-0 text-xs text-muted-foreground">Cargando documentos…</p>
      : documents.length === 0 ? <p className="m-0 text-xs text-muted-foreground">El protocolo no tiene documentos vigentes para vincular.</p> : null}
  </div>
}
