import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { FormAlert } from '@/components/shared/FormAlert'

/**
 * Renderiza todas las páginas de un PDF en canvas con pdf.js, que se carga de
 * forma diferida. El ancho de cada página sigue al contenedor y al zoom del
 * visor; el scroll lo aporta el wrapper de `FileViewerDialog`.
 */
export function PdfPagesViewer({ blob, name, zoom }: { blob: Blob; name: string; zoom: number }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasesRef = useRef(new Map<number, HTMLCanvasElement>())
  const [width, setWidth] = useState(0)
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  // Un blob nuevo reinicia el estado durante el render, antes de montar los
  // canvas, para no pintar páginas del archivo anterior.
  const [source, setSource] = useState(blob)
  if (source !== blob) {
    setSource(blob)
    setPdfDocument(null)
    setPageCount(0)
    setStatus('loading')
  }

  // El ancho útil lo marca el contenedor real: el modal cambia de tamaño con la
  // ventana y el zoom solo escala a partir de él.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const measure = () => setWidth(container.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  // Carga diferida de pdf.js: el documento se destruye al cambiar de blob o al
  // desmontar, para no dejar el worker ni el transporte abiertos.
  // Se usa el build legacy (polyfills) para navegadores sin las APIs recientes
  // que usa pdf.js 6.
  useEffect(() => {
    let active = true
    let loadingTask: PDFDocumentLoadingTask | null = null
    void (async () => {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
        const workerUrl = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
        if (!active) return
        loadingTask = pdfjs.getDocument({ data: await blob.arrayBuffer() })
        const loaded = await loadingTask.promise
        if (!active) return
        setPdfDocument(loaded)
        setPageCount(loaded.numPages)
      } catch {
        if (active) setStatus('error')
      }
    })()
    return () => {
      active = false
      void loadingTask?.destroy()
    }
  }, [blob])

  // Render de todas las páginas. Cualquier cambio de documento, zoom o ancho
  // cancela los renders en curso antes de volver a pintar.
  useEffect(() => {
    if (!pdfDocument || width <= 0) return
    const canvases = canvasesRef.current
    const renderTasks: RenderTask[] = []
    let active = true
    void (async () => {
      try {
        const pixelRatio = window.devicePixelRatio || 1
        for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
          const canvas = canvases.get(pageNumber)
          if (!canvas) continue
          const page = await pdfDocument.getPage(pageNumber)
          if (!active) return
          const baseViewport = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: (width * (zoom / 100)) / baseViewport.width })
          canvas.width = Math.max(1, Math.round(viewport.width * pixelRatio))
          canvas.height = Math.max(1, Math.round(viewport.height * pixelRatio))
          canvas.style.width = `${viewport.width}px`
          canvas.style.height = `${viewport.height}px`
          const renderTask = page.render({
            canvas,
            viewport,
            transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0],
          })
          renderTasks.push(renderTask)
          await renderTask.promise
          if (!active) return
        }
        if (active) setStatus('ready')
      } catch {
        // Al cancelar, pdf.js rechaza con RenderingCancelledException: solo es
        // un fallo real si el efecto sigue activo.
        if (active) setStatus('error')
      }
    })()
    return () => {
      active = false
      for (const renderTask of renderTasks) {
        try {
          renderTask.cancel()
        } catch {
          // El render ya había terminado.
        }
      }
    }
  }, [pdfDocument, width, zoom])

  const pageNumbers = Array.from({ length: pageCount }, (_, index) => index + 1)

  return (
    <div ref={containerRef} className="ex-protocolo-file-viewer__pdf-pages" role="group" aria-label={`Páginas de ${name}`}>
      {status === 'loading' && <div role="status" className="ex-protocolo-file-viewer__state">Cargando PDF…</div>}
      {status === 'error' && (
        <FormAlert>No se pudo mostrar el PDF. Usa Descargar para abrirlo en tu dispositivo.</FormAlert>
      )}
      {status !== 'error' && pageNumbers.map((pageNumber) => (
        // hrl-nativo: canvas de render de pdf.js
        <canvas
          key={pageNumber}
          className="ex-protocolo-file-viewer__pdf-page"
          aria-label={`Página ${pageNumber} de ${pageCount}`}
          ref={(element) => {
            if (element) canvasesRef.current.set(pageNumber, element)
            else canvasesRef.current.delete(pageNumber)
          }}
        />
      ))}
    </div>
  )
}
