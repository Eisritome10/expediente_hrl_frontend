import { Button, Icon, Stack } from '@hrl/core-ui'
import { useEffect, useRef, useState } from 'react'
import { notify } from '@/lib/notify'
import type { ProtocolDraftFile } from '@/types/entities'
import { FileViewButton } from './FilePreviewButton'
import { getProtocolErrorMessage } from './protocol-error-messages'

/** Ver y descargar un archivo del borrador recuperándolo del servidor. */
export function DraftFileActions({ file, load }: { file: Pick<ProtocolDraftFile, 'id' | 'originalName'> & { updatedAt?: string }; load: () => Promise<Blob> }) {
  const [downloading, setDownloading] = useState(false)
  const resources = useRef(new Map<string, number>())
  useEffect(() => {
    const urls = resources.current
    return () => {
      urls.forEach((timer, url) => { window.clearTimeout(timer); URL.revokeObjectURL(url) })
      urls.clear()
    }
  }, [file.id])

  async function download() {
    if (downloading) return
    setDownloading(true)
    try {
      const blob = await load()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.originalName
      link.click()
      const timer = window.setTimeout(() => { URL.revokeObjectURL(url); resources.current.delete(url) }, 1000)
      resources.current.set(url, timer)
    } catch (error) {
      notify.error(getProtocolErrorMessage(error))
    } finally {
      setDownloading(false)
    }
  }

  return <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-files__actions">
    <FileViewButton key={`${file.id}-${file.updatedAt ?? ''}`} name={file.originalName} load={load} variant="outline" />
    <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-files__action" loading={downloading} loadingText="Descargar" disabled={downloading}
      onClick={() => void download()} aria-label={`Descargar ${file.originalName}`}>
      <Icon name="sh-export" />Descargar
    </Button>
  </Stack>
}
