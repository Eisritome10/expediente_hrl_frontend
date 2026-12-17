import { useEffect, useState, type ReactElement } from 'react'
import { Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from './SharedDialogBody'

export interface DownloadOverlayProps {
  open: boolean
  label: string
}

function formatElapsed(n: number): string {
  if (n < 60) return `${n} s`
  return `${Math.floor(n / 60)} min ${String(n % 60).padStart(2, '0')} s`
}

function ElapsedTimer(): ReactElement {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <p data-slot="download-elapsed" className="ex-download-elapsed">Tiempo transcurrido: {formatElapsed(seconds)}</p>
  )
}

export function DownloadOverlay({ open, label }: DownloadOverlayProps): ReactElement | null {
  return open ? <OpenDownloadOverlay label={label} /> : null
}

const noop = () => {}

function OpenDownloadOverlay({ label }: Pick<DownloadOverlayProps, 'label'>): ReactElement {
  return (
    <Dialog title={label} onClose={noop} closeButton={false} maxWidth="32rem">
      <SharedDialogBody blocking>
        <Stack gap={4}>
          <p className="ex-download-description">Esto puede tardar unos segundos. No cierres esta ventana.</p>
          <div data-slot="download-progress" role="status" aria-label="Descargando">
            <Stack align="center" gap={4}>
              {/* hrl-nativo: aro sin texto para conservar el status accesible de descarga. */}
              <span className="hrl-cargando__aro" aria-hidden="true" />
              <ElapsedTimer />
            </Stack>
          </div>
        </Stack>
      </SharedDialogBody>
    </Dialog>
  )
}
