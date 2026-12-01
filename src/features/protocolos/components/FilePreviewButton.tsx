import { useEffect, useRef, useState } from 'react'
import { Eye } from 'lucide-react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FileVisual } from '@/components/shared/FileVisual'
import type { ProtocolFile } from '@/types/entities'

/** La imagen privada solo se descarga cuando el usuario solicita verla. */
export function FilePreviewButton({ protocolId, scope, file }: { protocolId: string; scope: ProtocolFilesScope; file: ProtocolFile }) {
  const [open, setOpen] = useState(false)
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimeType)) return null
  return <><Button type="button" variant="ghost" className="min-h-11" onClick={() => setOpen(true)} aria-label={`Ver imagen: ${file.originalName}`}><Eye aria-hidden="true" />Ver imagen</Button>
    {open && <ImagePreview protocolId={protocolId} scope={scope} file={file} onClose={() => setOpen(false)} />}</>
}
function ImagePreview({ protocolId, scope, file, onClose }: { protocolId: string; scope: ProtocolFilesScope; file: ProtocolFile; onClose: () => void }) {
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const imageRef = useRef<HTMLImageElement>(null)
  useEffect(() => {
    let active = true
    let url: string | undefined
    void downloadProtocolFile(protocolId, file.id, scope).then(blob => {
      if (!active) return
      url = URL.createObjectURL(blob)
      if (imageRef.current) imageRef.current.src = url
      setLoading(false)
    }).catch(() => { if (active) { setError(true); setLoading(false) } })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [protocolId, file.id, scope])
  return <FormDialog title="Vista previa del archivo" description={file.originalName} onClose={onClose} size="lg" footer={<Button type="button" onClick={onClose}>Cerrar</Button>}>
    <div className="grid min-w-0 justify-items-center gap-3"><FileVisual name={file.originalName} />
      {loading && <p role="status">Cargando imagen…</p>}
      {error && <FormAlert>No se pudo cargar la imagen. Puedes cerrar y volver a intentarlo.</FormAlert>}
      <img ref={imageRef} alt={file.originalName} className="max-h-[60vh] max-w-full object-contain" onError={() => setError(true)} />
    </div>
  </FormDialog>
}
