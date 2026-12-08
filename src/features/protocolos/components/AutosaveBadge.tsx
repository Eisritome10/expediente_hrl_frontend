import { Badge } from '@hrl/core-ui'
import { formatTime } from '@/lib/utils'

export interface AutosaveBadgeProps {
  savedAt: string | null
  storageFailed: boolean
  paused: boolean
}

export function AutosaveBadge({ savedAt, storageFailed, paused }: AutosaveBadgeProps) {
  const visible = storageFailed || paused || savedAt !== null

  return (
    <span data-slot="autosave-status" role="status" aria-live="polite" aria-atomic="true">
      {visible && <span className="ex-protocolo-autosave"><Badge tone={storageFailed ? 'crit' : paused ? 'warn' : 'ok'} label={<>
        {storageFailed ? 'No se pudo guardar' : paused ? 'Guardado pausado' : <>
          Borrador guardado <time data-slot="autosave-time" dateTime={savedAt!} className="ex-protocolo-number">{formatTime(savedAt!)}</time>
        </>}
      </>} /></span>}
    </span>
  )
}
