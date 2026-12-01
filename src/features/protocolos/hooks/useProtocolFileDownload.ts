import { useRef, useState } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { useDownloadTask } from '@/hooks/useDownloadTask'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { notify } from '@/lib/notify'
import type { ProtocolFile } from '@/types/entities'

export function useProtocolFileDownload(protocolId: string, scope: ProtocolFilesScope) {
  const { run } = useDownloadTask()
  const busy = useRef(false)
  const [downloading, setDownloading] = useState<string | null>(null)

  async function download(file: ProtocolFile) {
    if (busy.current) return
    busy.current = true
    setDownloading(file.id)
    try {
      const blob = await run('Descargando archivo…', () => downloadProtocolFile(protocolId, file.id, scope))
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.originalName
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      notify.error(getProtocolErrorMessage(error))
    } finally {
      busy.current = false
      setDownloading(null)
    }
  }

  return { download, downloading }
}
