import type { CorrectionSubmission, SubmissionDataState } from '@/types/entities'
import {
  EDITABLE_FIELD_LABELS,
  formatDataValue,
  type ProtocolEditableField,
} from './protocol-editable-fields'

const DATA_STATE_LABELS: Partial<Record<SubmissionDataState, string>> = {
  PENDING: 'Pendiente de evaluación',
  APPLIED: 'Aplicado',
  NOT_APPLIED: 'No aplicado',
}

/** Cambios propuestos a los datos del protocolo en una subsanación. */
export function SubmissionDataChanges({
  submission,
}: {
  submission: Pick<CorrectionSubmission, 'dataChanges' | 'dataState' | 'researchLineNames'>
}) {
  if (!submission.dataChanges?.length) return null

  const stateLabel = DATA_STATE_LABELS[submission.dataState]

  return <section aria-label="Cambios propuestos a los datos del protocolo" className="grid min-w-0 gap-2">
    {stateLabel && <p className="m-0 w-fit bg-background px-2 py-1 text-xs font-semibold">{stateLabel}</p>}
    <ul className="m-0 grid min-w-0 list-none gap-2 p-0">
      {submission.dataChanges.map((change, index) => {
        const label = change.field in EDITABLE_FIELD_LABELS
          ? EDITABLE_FIELD_LABELS[change.field as ProtocolEditableField]
          : change.field
        return <li key={`${change.field}-${index}`} className="grid min-w-0 gap-1">
          <p className="m-0 text-sm font-semibold [overflow-wrap:anywhere]">{label}</p>
          <p className="m-0 text-sm text-muted-foreground [overflow-wrap:anywhere]">
            Antes: <span className="line-through">{formatDataValue(change.field, change.previous, submission.researchLineNames)}</span>
          </p>
          <p className="m-0 text-sm [overflow-wrap:anywhere]">
            Después: {formatDataValue(change.field, change.next, submission.researchLineNames)}
          </p>
        </li>
      })}
    </ul>
  </section>
}
