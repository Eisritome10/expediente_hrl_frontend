import type { CorrectionSubmission, SubmissionDataState } from '@/types/entities'
import { Stack } from '@hrl/core-ui'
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

  return <Stack as="section" gap={2} aria-label="Cambios propuestos a los datos del protocolo" className="ex-protocolo-submission__changes">
    {stateLabel && <p className="ex-protocolo-submission__state">{stateLabel}</p>}
    <Stack as="ul" gap={2} className="ex-protocolo-submission__change-list">
      {submission.dataChanges.map((change, index) => {
        const label = change.field in EDITABLE_FIELD_LABELS
          ? EDITABLE_FIELD_LABELS[change.field as ProtocolEditableField]
          : change.field
        return <Stack as="li" gap={1} key={`${change.field}-${index}`} className="ex-protocolo-submission__change">
          <p className="ex-protocolo-submission__change-label">{label}</p>
          <div className="ex-protocolo-submission__compare">
            <div className="ex-protocolo-submission__slot ex-protocolo-submission__slot--old">
              <span className="ex-protocolo-submission__slot-label ex-protocolo-submission__slot-label--old">Valor actual</span>
              <p className="ex-protocolo-submission__previous">
                <span className="ex-protocolo-submission__previous-value">{formatDataValue(change.field, change.previous, submission.researchLineNames)}</span>
              </p>
            </div>
            <div className="ex-protocolo-submission__slot ex-protocolo-submission__slot--new">
              <span className="ex-protocolo-submission__slot-label ex-protocolo-submission__slot-label--new">Nuevo valor propuesto</span>
              <p className="ex-protocolo-submission__next">
                {formatDataValue(change.field, change.next, submission.researchLineNames)}
              </p>
            </div>
          </div>
        </Stack>
      })}
    </Stack>
  </Stack>
}
