import { useEffect, useState, type KeyboardEvent } from 'react'
import { Button, Stack, Icon, cx } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { formatFileSize, viewableMimeType, viewerKind } from './protocol-file-rules'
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
    <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__action" disabled={!blob} onClick={download} aria-label={`Descargar ${name}`}>
      <Icon name="sh-export" aria-hidden="true" />Descargar
    </Button>
  )

  return <FormDialog size="xl" title={title} description={<span className="ex-protocolo-file-dialog__wrap">{name}</span>} onClose={onClose}
    footer={<>
      <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__action" onClick={onClose}>Cerrar</Button>
      {downloadButton}
    </>}>
    <Stack gap={3} className="ex-protocolo-file-viewer__body" onKeyDown={handleZoomKeyDown}>
      {file && <details className="ex-protocolo-file-viewer__details">
        <summary className="ex-protocolo-file-viewer__summary">Metadatos · {formatFileSize(file.sizeBytes)}</summary>
        <dl className="ex-protocolo-file-viewer__metadata">
          <div><dt className="ex-protocolo-file-dialog__muted">Tamaño</dt><dd>{formatFileSize(file.sizeBytes)}</dd></div>
          <div><dt className="ex-protocolo-file-dialog__muted">Creado</dt><dd>{formatReportDateTime(file.createdAt)}</dd></div>
          <div><dt className="ex-protocolo-file-dialog__muted">Modificado</dt><dd>{formatReportDateTime(file.updatedAt)}</dd></div>
          {showUploadedBy && file.uploadedBy?.fullName && <div><dt className="ex-protocolo-file-dialog__muted">Subido por</dt><dd>{file.uploadedBy.fullName}</dd></div>}
        </dl>
      </details>}
      {loading && <p role="status">Cargando archivo…</p>}
      {error && <FormAlert>No se pudo cargar el archivo. Puedes cerrar y volver a intentarlo.</FormAlert>}
      {kind !== null && !error && <Stack direction="row" wrap gap={2} role="toolbar" aria-label="Controles de zoom"
        className="ex-protocolo-file-viewer__toolbar">
        <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__action" disabled={zoom <= ZOOM_MIN}
          onClick={() => setZoom((current) => zoomOut(current))} aria-label="Alejar">
          <span aria-hidden="true">−</span>Alejar
        </Button>
        <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__action" disabled={zoom >= ZOOM_MAX}
          onClick={() => setZoom((current) => zoomIn(current))} aria-label="Acercar">
          <span aria-hidden="true">+</span>Acercar
        </Button>
        <Button data-slot="button" type="button" tone="ghost" className="ex-protocolo-file-dialog__action" onClick={() => setZoom(ZOOM_DEFAULT)}
          aria-label="Restablecer zoom al 100%">
          <Icon name="sh-refresh" aria-hidden="true" />Restablecer
        </Button>
        <span role="status" className="ex-protocolo-file-viewer__zoom">{formatZoom(zoom)}</span>
      </Stack>}
      {!error && kind === 'image' && url && <div className="ex-protocolo-file-viewer__scroll">
        <img src={url} alt={name} style={{ width: `${zoom}%` }}
          className={cx('ex-protocolo-file-viewer__image', zoom > ZOOM_DEFAULT ? 'ex-protocolo-file-viewer__image--large' : 'ex-protocolo-file-viewer__image--fit')} />
      </div>}
      {!error && kind === 'pdf' && <Stack gap={3} className="ex-protocolo-file-viewer__body">
        {url && <div className="ex-protocolo-file-viewer__scroll">
          {/*
            El fragmento #zoom de un iframe PDF no es fiable entre navegadores.
            Se escala por tamaño: el wrapper interno mide zoom% de ancho y su
            alto acompaña al zoom, mientras el iframe ocupa su 100%.
          */}
          <div style={{ width: `${zoom}%`, height: `${(70 * zoom) / 100}vh` }}>
            <iframe title={name} src={url} className="ex-protocolo-file-viewer__pdf" />
          </div>
        </div>}
        <p className="ex-protocolo-file-dialog__hint">Si el PDF no se muestra en tu navegador, descárgalo con el botón Descargar.</p>
      </Stack>}
      {!error && kind === 'text' && text !== null && <div className="ex-protocolo-file-viewer__scroll">
        <pre style={{ fontSize: `${(12 * zoom) / 100}px` }} className="ex-protocolo-file-viewer__text">{text}</pre>
      </div>}
      {/*
        Contenedor DOCX: conserva su identidad y nunca pasa a display:none
        mientras docx-preview renderiza. El ancho compensado (100/zoom %) hace
        que el área escalada mida el ancho visible y el wrapper externo sea el
        que desplaza; overflow visible evita que el propio contenedor recorte
        las páginas fijas de docx-preview. El alto del wrapper se compensa con
        el alto medido para que el scroll vertical siga a la escala.
      */}
      <div className={cx('ex-protocolo-file-viewer__scroll', kind !== 'docx' && 'ex-protocolo-file-viewer__hidden')}>
        <div className="ex-protocolo-file-viewer__docx-height" style={docxHeight > 0 ? { height: `${(docxHeight * zoom) / 100}px` } : undefined}>
          <div ref={setDocxContainer}
            className={cx('ex-protocolo-file-viewer__docx', kind !== 'docx' && 'ex-protocolo-file-viewer__hidden', (loading || error) && 'ex-protocolo-file-viewer__docx--loading')}
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top left',
              width: `${10000 / zoom}%`,
              overflow: loading || error ? 'hidden' : 'visible',
            }} />
        </div>
      </div>
    </Stack>
  </FormDialog>
}
