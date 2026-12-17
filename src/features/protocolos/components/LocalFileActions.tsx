import { Button, Icon, Stack } from '@hrl/core-ui'
import { useCallback, useEffect, useRef } from 'react'
import { FileViewButton } from './FilePreviewButton'

export function LocalFileActions({ file }: { file: File }) {
  const load = useCallback(() => Promise.resolve(file), [file])
  const resources = useRef(new Map<string, number>())
  useEffect(() => {
    const urls = resources.current
    return () => {
      urls.forEach((timer, url) => { window.clearTimeout(timer); URL.revokeObjectURL(url) })
      urls.clear()
    }
  }, [file])
  function download() {
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    const timer = window.setTimeout(() => { URL.revokeObjectURL(url); resources.current.delete(url) }, 1000)
    resources.current.set(url, timer)
  }
  return <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-files__actions">
    <FileViewButton key={`${file.name}-${file.lastModified}`} name={file.name} load={load} variant="outline" />
    <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-files__action" onClick={download} aria-label={`Descargar ${file.name}`}><Icon name="sh-export" />Descargar</Button>
  </Stack>
}
