import { Alert, Stack } from '@hrl/core-ui'
import type { AppliedProtocolFieldChange, AppliedSubmissionChanges } from '@/types/entities'

/** Presenta el resumen de cambios aplicados al protocolo tras aceptar una subsanación. */
export function SubmissionAppliedChanges({
  appliedChanges,
  title = 'Cambios aplicados al protocolo',
  tone = 'success',
}: {
  appliedChanges: AppliedSubmissionChanges | null | undefined
  title?: string
  tone?: 'success' | 'info'
}) {
  if (!appliedChanges) return null
  const fields = appliedChanges.fields ?? []
  const files = appliedChanges.files ?? []
  if (fields.length === 0 && files.length === 0) return null

  return (
    <Stack as="section" gap={3} aria-label={title} className="ex-protocolo-submission__changes">
      <Alert tone={tone} title={title}>
        {files.length > 0 && fields.length > 0
          ? 'La observación quedó subsanada y se actualizaron documentos y datos del protocolo.'
          : files.length > 0
            ? 'La observación quedó subsanada y se actualizaron los documentos del protocolo.'
            : 'La observación quedó subsanada y se actualizaron los datos del protocolo.'}
      </Alert>

      {files.length > 0 && (
        <Stack as="ul" gap={2} className="ex-protocolo-submission__change-list">
          {files.map((file, index) => (
            <Stack as="li" gap={1} key={`applied-file-${index}`} className="ex-protocolo-submission__change">
              <p className="ex-protocolo-submission__change-label">
                {file.action === 'REPLACE' ? `Documento actualizado: ${file.documentName}` : `Documento incorporado: ${file.documentName}`}
              </p>
              <p className="ex-protocolo-submission__next">
                {file.fileName}
                {file.action === 'REPLACE'
                  ? ` (v${file.fromVersion ?? 1} → v${file.toVersion})`
                  : ` (v${file.toVersion})`}
              </p>
            </Stack>
          ))}
        </Stack>
      )}

      {fields.length > 0 && <AppliedFieldChangesList fields={fields} />}
    </Stack>
  )
}

export function AppliedFieldChangesList({ fields }: { fields: readonly AppliedProtocolFieldChange[] }) {
  if (fields.length === 0) return null
  return (
    <Stack as="ul" gap={2} className="ex-protocolo-submission__change-list">
      {fields.map((change, index) => (
        <Stack as="li" gap={1} key={`${change.field}-${index}`} className="ex-protocolo-submission__change">
          <p className="ex-protocolo-submission__change-label">{change.label}</p>
          <div className="ex-protocolo-submission__compare">
            <div className="ex-protocolo-submission__slot ex-protocolo-submission__slot--old">
              <span className="ex-protocolo-submission__slot-label ex-protocolo-submission__slot-label--old">Valor anterior</span>
              <p className="ex-protocolo-submission__previous">
                <span className="ex-protocolo-submission__previous-value">{change.previousDisplay}</span>
              </p>
            </div>
            <div className="ex-protocolo-submission__slot ex-protocolo-submission__slot--new">
              <span className="ex-protocolo-submission__slot-label ex-protocolo-submission__slot-label--new">Nuevo valor aplicado</span>
              <p className="ex-protocolo-submission__next">{change.nextDisplay}</p>
            </div>
          </div>
        </Stack>
      ))}
    </Stack>
  )
}
