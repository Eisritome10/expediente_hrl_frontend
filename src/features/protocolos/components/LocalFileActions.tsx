import { useCallback, useEffect, useRef } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
  return <div className="flex flex-wrap items-center gap-2">
    <FileViewButton key={`${file.name}-${file.lastModified}`} name={file.name} load={load} />
    <Button type="button" variant="ghost" className="min-h-11" onClick={download} aria-label={`Descargar ${file.name}`}><Download aria-hidden="true" />Descargar</Button>
  </div>
}
