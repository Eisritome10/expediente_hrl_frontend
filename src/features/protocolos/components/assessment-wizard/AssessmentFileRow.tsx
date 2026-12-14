import { Badge, type BadgeTone } from '@hrl/core-ui'
import type { SubmissionFile } from '@/types/entities'
import { SubmissionFileRow } from '../SubmissionFileRow'
import { submissionItemView } from '../document-version-history'

const ACTION_TONES: Record<SubmissionFile['action'], BadgeTone> = {
  REPLACE: 'info',
  ADD: 'ok',
  LEGACY: 'none',
}

/**
 * Indicación única de acción del archivo dentro de la evaluación: «Agrega» o
 * «Reemplaza vN → vM». No repite el estado del envío («Pendiente») ni el rótulo
 * del documento nuevo, que pertenecen a otras vistas.
 */
function assessmentFileActionLabel(entry: SubmissionFile): string {
  const view = submissionItemView(entry)
  if (entry.action !== 'REPLACE') return view.actionLabel
  const fromVersion = entry.fromVersion ?? entry.replaces?.version ?? null
  const toVersion = entry.toVersion ?? (fromVersion !== null ? fromVersion + 1 : null)
  return fromVersion !== null && toVersion !== null ? `Reemplaza v${fromVersion} → v${toVersion}` : view.actionLabel
}

/** Fila estándar de archivo de la evaluación, compartida por «Revisar» y «Confirmar». */
export function AssessmentFileRow({ protocolId, entry }: { protocolId: string; entry: SubmissionFile }) {
  const view = submissionItemView(entry)
  const hideDocumentLabel = entry.action === 'LEGACY' && view.documentLabel === 'DOCUMENTO'
  return (
    <SubmissionFileRow
      protocolId={protocolId}
      scope="staff"
      file={entry.file}
      caption={hideDocumentLabel ? undefined : view.documentLabel}
      badge={<Badge tone={ACTION_TONES[entry.action]} label={assessmentFileActionLabel(entry)} />}
    />
  )
}
