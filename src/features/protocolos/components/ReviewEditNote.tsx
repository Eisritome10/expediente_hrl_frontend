import { formatInstant } from '../../../lib/date-format.ts'
import type { ReviewEditHistoryEntry } from '../../../types/entities.ts'
import { visibleEditHistory } from './review-edit-history.ts'
import { Stack } from '@hrl/core-ui'

export interface ReviewEditMetadata {
  editedAt?: string | null
  editedByLabel?: string | null
  editNote?: string | null
  editHistory?: ReviewEditHistoryEntry[]
}

/** Última edición del dictamen, visible para el personal y el investigador. */
export function ReviewEditNote({ editedAt, editedByLabel, editNote, editHistory }: ReviewEditMetadata) {
  const history = visibleEditHistory(editHistory)
  if (!editedAt && history.length <= 1) return null
  return <Stack gap={2} className="ex-protocolo-review__edit">
    {editedAt && <p className="ex-protocolo-review__edit-note">
    Editado por {editedByLabel || 'Usuario no disponible'} · {formatInstant(editedAt)}{editNote && <> — <span className="ex-protocolo-review__note">{editNote}</span></>}
    </p>}
    {/* hrl-nativo: se conserva el despliegue nativo existente sin añadir estado en JS. */}
    {history.length > 1 && <details className="ex-protocolo-review__history">
      <summary className="ex-protocolo-review__history-toggle">Historial de ediciones ({history.length})</summary>
      <Stack as="ul" gap={2} className="ex-protocolo-review__history-list">
        {history.map((entry, index) => <li key={index} className="ex-protocolo-review__history-entry">
          {entry.editedByLabel} · {formatInstant(entry.editedAt)} — <span className="ex-protocolo-review__note">{entry.note}</span>
        </li>)}
      </Stack>
    </details>}
  </Stack>
}
