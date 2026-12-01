import { useCallback, useEffect, useRef, useState } from 'react'
import { Eye } from 'lucide-react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FileVisual } from '@/components/shared/FileVisual'
import type { ProtocolFile } from '@/types/entities'
import { viewableMimeType } from './protocol-file-rules'
import { notify } from '@/lib/notify'

/** La imagen privada solo se descarga cuando el usuario solicita verla. */
export function FilePreviewButton({ protocolId, scope, file }: { protocolId: string; scope: ProtocolFilesScope; file: ProtocolFile }) {
  const load = useCallback(() => downloadProtocolFile(protocolId, file.id, scope), [protocolId, file.id, scope])
  return <FileViewButton name={file.originalName} load={load} />
}

/** Abre la pestaña durante el clic para detectar bloqueos antes de descargar. */
export function FileViewButton({ name, load }: { name: string; load: () => Promise<Blob> }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const resources = useRef(new Map<string, number>())
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    const urls = resources.current
    return () => {
      mounted.current = false
      urls.forEach((timer, url) => { window.clearInterval(timer); URL.revokeObjectURL(url) })
      urls.clear()
    }
  }, [])
  const mime = viewableMimeType(name)
  if (!mime) return null
  async function view() {
    if (mime?.startsWith('image/')) { setOpen(true); return }
    const tab = window.open('about:blank', '_blank')
    if (!tab) { notify.error('El navegador bloqueó la ventana. Permite las ventanas emergentes para ver el archivo.'); return }
    tab.opener = null
    setLoading(true)
    try {
      const blob = await load()
      if (!mounted.current || tab.closed) { tab.close(); return }
      const url = URL.createObjectURL(new Blob([blob], { type: mime === 'text/plain' ? 'text/plain;charset=utf-8' : mime! }))
      const timer = window.setInterval(() => {
        if (tab.closed) { URL.revokeObjectURL(url); window.clearInterval(timer); resources.current.delete(url) }
      }, 1000)
      resources.current.set(url, timer)
      tab.location.replace(url)
    } catch {
      tab.close()
      if (mounted.current) notify.error('No se pudo abrir el archivo. Vuelve a intentarlo.')
    } finally {
      if (mounted.current) setLoading(false)
    }
  }
  return <><Button type="button" variant="ghost" className="min-h-11" disabled={loading} onClick={() => void view()} aria-label={`Ver ${name}`}><Eye aria-hidden="true" />{loading ? 'Abriendo…' : 'Ver'}</Button>
    {open && <ImagePreview name={name} load={load} onClose={() => setOpen(false)} />}</>
}
function ImagePreview({ name, load, onClose }: { name: string; load: () => Promise<Blob>; onClose: () => void }) {
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const imageRef = useRef<HTMLImageElement>(null)
  useEffect(() => {
    let active = true
    let url: string | undefined
    void load().then(blob => {
      if (!active) return
      url = URL.createObjectURL(new Blob([blob], { type: viewableMimeType(name) ?? blob.type }))
      if (imageRef.current) imageRef.current.src = url
      setLoading(false)
    }).catch(() => { if (active) { setError(true); setLoading(false) } })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [load, name])
  return <FormDialog title="Vista previa del archivo" description={name} onClose={onClose} size="lg" footer={<Button type="button" onClick={onClose}>Cerrar</Button>}>
    <div className="grid min-w-0 justify-items-center gap-3"><FileVisual name={name} />
      {loading && <p role="status">Cargando imagen…</p>}
      {error && <FormAlert>No se pudo cargar la imagen. Puedes cerrar y volver a intentarlo.</FormAlert>}
      <img ref={imageRef} alt={name} className="max-h-[60vh] max-w-full object-contain" onError={() => setError(true)} />
    </div>
  </FormDialog>
}
