import { useEffect, useState, type KeyboardEvent } from 'react'
import { Download, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { docxContainerClassName, formatFileSize, viewableMimeType, viewerKind } from './protocol-file-rules'
import type { ProtocolFile } from '@/types/entities'
import { formatReportDateTime } from './protocol-review-labels'
import { ZOOM_DEFAULT, ZOOM_MAX, ZOOM_MIN, formatZoom, zoomIn, zoomOut } from './viewer-zoom'

const SAFE_DOCX_LINK_PREFIXES = ['http://', 'https://', 'mailto:', '#']

function isSafeDocxHref(href: string): boolean {
  const value = href.trim().toLowerCase()
  return SAFE_DOCX_LINK_PREFIXES.some((prefix) => value.startsWith(prefix))
}

function resetDocxContainer(container: HTMLDivElement | null) {
  if (container) container.innerHTML = ''
}

/** Visor modal único para imágenes, PDF, texto y DOCX con descarga del blob cargado. */
export function FileViewerDialog({ name, title = 'Vista de archivo', file, showUploadedBy = false, load, onClose }: {
  name: string
  title?: string
  file?: ProtocolFile
  showUploadedBy?: boolean
  load: () => Promise<Blob>
  onClose: () => void
}) {
  const kind = viewerKind(name)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [text, setText] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [zoom, setZoom] = useState(ZOOM_DEFAULT)
  // Alto real del DOCX sin escalar: permite que el wrapper de scroll mida lo
  // que ocupa el contenido ya transformado y no deje espacio en blanco.
  const [docxHeight, setDocxHeight] = useState(0)
  // El contenido del FormDialog vive en un portal de Radix y puede montarse
  // después del primer efecto: se guarda en estado para reejecutar la carga
  // del DOCX cuando el contenedor exista, en lugar de capturar un ref nulo.
  const [docxContainer, setDocxContainer] = useState<HTMLDivElement | null>(null)

  // Cada archivo abre el visor con el zoom restablecido: se detecta el cambio
  // de [name, load] durante el render en lugar de con un efecto.
  const [zoomSource, setZoomSource] = useState<[string, () => Promise<Blob>]>([name, load])
  if (zoomSource[0] !== name || zoomSource[1] !== load) {
    setZoomSource([name, load])
    setZoom(ZOOM_DEFAULT)
  }

  useEffect(() => {
    // El DOCX se renderiza en su propio efecto, que espera al contenedor.
    if (kind === 'docx') return
    let active = true
    let objectUrl: string | null = null
    void (async () => {
      try {
        const loaded = await load()
        if (!active) return
        setBlob(loaded)
        if (kind === 'image' || kind === 'pdf') {
          objectUrl = URL.createObjectURL(new Blob([loaded], { type: viewableMimeType(name) ?? loaded.type }))
          setUrl(objectUrl)
        } else if (kind === 'text') {
          const content = await loaded.text()
          if (!active) return
          setText(content)
        }
      } catch {
        if (active) setError(true)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [load, name, kind])

  useEffect(() => {
    // Sin contenedor (portal aún no montado) no se renderiza ni se toca loading.
    if (kind !== 'docx' || !docxContainer) return
    let active = true
    void (async () => {
      try {
        const loaded = await load()
        if (!active) return
        setBlob(loaded)
        const { renderAsync } = await import('docx-preview')
        if (!active) return
        resetDocxContainer(docxContainer)
        await renderAsync(loaded, docxContainer)
        if (!active) return
        docxContainer.querySelectorAll('a').forEach((anchor) => {
          const href = anchor.getAttribute('href')
          if (href === null || !isSafeDocxHref(href)) {
            anchor.removeAttribute('href')
            anchor.removeAttribute('target')
            return
          }
          anchor.setAttribute('rel', 'noopener noreferrer')
          anchor.setAttribute('target', '_blank')
        })
      } catch {
        if (active) setError(true)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
      resetDocxContainer(docxContainer)
    }
  }, [load, name, kind, docxContainer])

  useEffect(() => {
    // Docx-preview no cambia el alto de layout al escalar: se observa el
    // contenido renderizado para compensar el alto del wrapper de scroll.
    if (kind !== 'docx' || !docxContainer) return
    const measure = () => setDocxHeight(docxContainer.scrollHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(docxContainer)
    return () => observer.disconnect()
  }, [kind, docxContainer])

  function download() {
    if (!blob) return
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }

  function handleZoomKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Atajos locales del visor: no secuestran combinaciones globales ni Esc.
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const target = event.target
    if (target instanceof HTMLElement && (target.isContentEditable
      || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return
    if (event.key === '+' || event.key === '=') {
      event.preventDefault()
      setZoom((current) => zoomIn(current))
    } else if (event.key === '-') {
      event.preventDefault()
      setZoom((current) => zoomOut(current))
    } else if (event.key === '0') {
      event.preventDefault()
      setZoom(ZOOM_DEFAULT)
    }
  }

  const downloadButton = (
    <Button type="button" variant="outline" className="min-h-11" disabled={!blob} onClick={download} aria-label={`Descargar ${name}`}>
      <Download aria-hidden="true" />Descargar
    </Button>
  )

  return <FormDialog size="xl" title={title} description={<span className="[overflow-wrap:anywhere]">{name}</span>} onClose={onClose}
    footer={<>
      <Button type="button" variant="outline" className="min-h-11" onClick={onClose}>Cerrar</Button>
      {downloadButton}
    </>}>
    <div className="grid min-w-0 gap-3" onKeyDown={handleZoomKeyDown}>
      {file && <details className="min-w-0 rounded-none border border-border bg-muted px-3 py-2 text-xs">
        <summary className="min-h-11 cursor-pointer content-center font-medium">Metadatos · {formatFileSize(file.sizeBytes)}</summary>
        <dl className="grid min-w-0 gap-2 pb-2 sm:grid-cols-2 [&_dd]:[overflow-wrap:anywhere]">
          <div><dt className="text-muted-foreground">Tamaño</dt><dd>{formatFileSize(file.sizeBytes)}</dd></div>
          <div><dt className="text-muted-foreground">Creado</dt><dd>{formatReportDateTime(file.createdAt)}</dd></div>
          <div><dt className="text-muted-foreground">Modificado</dt><dd>{formatReportDateTime(file.updatedAt)}</dd></div>
          {showUploadedBy && file.uploadedBy?.fullName && <div><dt className="text-muted-foreground">Subido por</dt><dd>{file.uploadedBy.fullName}</dd></div>}
        </dl>
      </details>}
      {loading && <p role="status">Cargando archivo…</p>}
      {error && <FormAlert>No se pudo cargar el archivo. Puedes cerrar y volver a intentarlo.</FormAlert>}
      {kind !== null && !error && <div role="toolbar" aria-label="Controles de zoom"
        className="sticky top-0 z-10 flex flex-wrap items-center gap-2 bg-background py-2">
        <Button type="button" variant="outline" className="min-h-11" disabled={zoom <= ZOOM_MIN}
          onClick={() => setZoom((current) => zoomOut(current))} aria-label="Alejar">
          <ZoomOut aria-hidden="true" />Alejar
        </Button>
        <Button type="button" variant="outline" className="min-h-11" disabled={zoom >= ZOOM_MAX}
          onClick={() => setZoom((current) => zoomIn(current))} aria-label="Acercar">
          <ZoomIn aria-hidden="true" />Acercar
        </Button>
        <Button type="button" variant="outline" className="min-h-11" onClick={() => setZoom(ZOOM_DEFAULT)}
          aria-label="Restablecer zoom al 100%">
          <RotateCcw aria-hidden="true" />Restablecer
        </Button>
        <span role="status" className="font-mono text-xs tabular-nums text-muted-foreground">{formatZoom(zoom)}</span>
      </div>}
      {!error && kind === 'image' && url && <div className="max-h-[75vh] overflow-auto sm:max-h-[70vh]">
        <img src={url} alt={name} style={{ width: `${zoom}%` }}
          className={zoom > ZOOM_DEFAULT ? 'mx-auto block max-w-none' : 'mx-auto block max-h-[70vh] max-w-full object-contain'} />
      </div>}
      {!error && kind === 'pdf' && <div className="grid min-w-0 gap-3">
        {url && <div className="max-h-[75vh] overflow-auto sm:max-h-[70vh]">
          {/*
            El fragmento #zoom de un iframe PDF no es fiable entre navegadores.
            Se escala por tamaño: el wrapper interno mide zoom% de ancho y su
            alto acompaña al zoom, mientras el iframe ocupa su 100%.
          */}
          <div style={{ width: `${zoom}%`, height: `${(70 * zoom) / 100}vh` }}>
            <iframe title={name} src={url} className="h-full w-full" />
          </div>
        </div>}
        <p className="text-xs text-muted-foreground">Si el PDF no se muestra en tu navegador, descárgalo con el botón Descargar.</p>
      </div>}
      {!error && kind === 'text' && text !== null && <div className="max-h-[75vh] overflow-auto sm:max-h-[70vh]">
        <pre style={{ fontSize: `${(12 * zoom) / 100}px` }} className="whitespace-pre-wrap [overflow-wrap:anywhere] bg-muted p-3 font-mono">{text}</pre>
      </div>}
      {/*
        Contenedor DOCX: conserva su identidad y nunca pasa a display:none
        mientras docx-preview renderiza. El ancho compensado (100/zoom %) hace
        que el área escalada mida el ancho visible y el wrapper externo sea el
        que desplaza; overflow visible evita que el propio contenedor recorte
        las páginas fijas de docx-preview. El alto del wrapper se compensa con
        el alto medido para que el scroll vertical siga a la escala.
      */}
      <div className={kind === 'docx' ? 'min-w-0 max-h-[75vh] overflow-auto sm:max-h-[70vh]' : 'hidden'}>
        <div className="relative" style={docxHeight > 0 ? { height: `${(docxHeight * zoom) / 100}px` } : undefined}>
          <div ref={setDocxContainer}
            className={`absolute top-0 left-0 ${docxContainerClassName(kind, loading, error)}`}
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top left',
              width: `${10000 / zoom}%`,
              overflow: loading || error ? 'hidden' : 'visible',
            }} />
        </div>
      </div>
    </div>
  </FormDialog>
}
