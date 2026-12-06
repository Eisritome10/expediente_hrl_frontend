import { formatInstant } from '../../../lib/date-format.ts'
import type { ReviewEditHistoryEntry } from '../../../types/entities.ts'
import { visibleEditHistory } from './review-edit-history.ts'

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
  return <div className="grid min-w-0 gap-2">
    {editedAt && <p className="m-0 border border-border bg-muted px-3 py-2 text-xs text-muted-foreground [overflow-wrap:anywhere]">
    Editado por {editedByLabel || 'Usuario no disponible'} · {formatInstant(editedAt)}{editNote && <> — <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{editNote}</span></>}
    </p>}
    {history.length > 1 && <details className="min-w-0 rounded-none border border-border px-3 text-muted-foreground">
      <summary className="cursor-pointer min-h-11 flex items-center text-xs font-medium focus-visible:outline-2 focus-visible:outline-ring">Historial de ediciones ({history.length})</summary>
      <ul className="m-0 grid gap-2 pb-3 pl-4 text-xs">
        {history.map((entry, index) => <li key={index} className="[overflow-wrap:anywhere]">
          {entry.editedByLabel} · {formatInstant(entry.editedAt)} — <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.note}</span>
        </li>)}
      </ul>
    </details>}
  </div>
}
