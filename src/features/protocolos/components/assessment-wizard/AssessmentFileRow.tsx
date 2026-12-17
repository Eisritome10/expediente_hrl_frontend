import { useState } from 'react'
import { Badge, Button, type BadgeTone } from '@hrl/core-ui'
import type { SubmissionFile } from '@/types/entities'
import { formatSentenceCase } from '../correction-add-checklist'
import { SubmissionFileRow } from '../SubmissionFileRow'
import { submissionItemView } from '../document-version-history'

const ACTION_TONES: Record<SubmissionFile['action'], BadgeTone> = {
  REPLACE: 'info',
  ADD: 'ok',
  LEGACY: 'none',
}

/**
 * Indicación única de acción del archivo dentro de la evaluación: «Agregado» o
 * «Reemplazado vN → vM». No repite el estado del envío («Pendiente») ni el rótulo
 * del documento nuevo, que pertenecen a otras vistas.
 */
function assessmentFileActionLabel(entry: SubmissionFile): string {
  const view = submissionItemView(entry)
  if (entry.action === 'ADD') return 'Agregado'
  if (entry.action !== 'REPLACE') return view.actionLabel
  const fromVersion = entry.fromVersion ?? entry.replaces?.version ?? null
  const toVersion = entry.toVersion ?? (fromVersion !== null ? fromVersion + 1 : null)
  return fromVersion !== null && toVersion !== null
    ? `Reemplazado v${fromVersion} → v${toVersion}`
    : 'Reemplazado'
}

/** Fila estándar de archivo de la evaluación, compartida por «Revisar» y «Confirmar». */
export function AssessmentFileRow({ protocolId, entry }: { protocolId: string; entry: SubmissionFile }) {
  const view = submissionItemView(entry)
  const hideDocumentLabel = entry.action === 'LEGACY' && view.documentLabel === 'DOCUMENTO'
  const [oldVisible, setOldVisible] = useState(false)
  const replaces = entry.action === 'REPLACE' ? entry.replaces : null
  const currentRow = (
    <SubmissionFileRow
      protocolId={protocolId}
      scope="staff"
      file={entry.file}
      caption={hideDocumentLabel ? undefined : formatSentenceCase(view.documentLabel)}
      badge={<Badge tone={ACTION_TONES[entry.action]} label={assessmentFileActionLabel(entry)} />}
    />
  )

  if (!replaces) return currentRow

  return (
    <div className="ex-assessment-replace-card">
      {currentRow}
      <div className="ex-assessment-replace-card__footer">
        <Button
          type="button"
          tone="ghost"
          size="sm"
          icon="sh-clock"
          aria-expanded={oldVisible}
          onClick={() => setOldVisible((visible) => !visible)}
        >
          {oldVisible ? `Ocultar v${replaces.version}` : `Ver v${replaces.version} (anterior)`}
        </Button>
      </div>
      {oldVisible && (
        <div className="ex-assessment-replace-card__previous">
          <SubmissionFileRow
            protocolId={protocolId}
            scope="staff"
            file={replaces}
            caption="Versión anterior"
            badge={<Badge tone="none" label={`v${replaces.version}`} />}
          />
        </div>
      )}
    </div>
  )
}
