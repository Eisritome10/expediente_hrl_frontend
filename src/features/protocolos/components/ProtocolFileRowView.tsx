import type { ReactNode, Ref } from 'react'
import { FileVisual } from '@/components/shared/FileVisual'
import { Button, DropdownMenu, IconButton, Stack, type DropdownItem } from '@hrl/core-ui'
import type { LongPressHandlers } from '@/hooks/useLongPress'

/**
 * Parte presentacional de la fila de archivo estándar del proyecto: icono,
 * caption/nombre, metadatos y acciones. `ProtocolFileRow` aporta el
 * comportamiento de los archivos del protocolo y el asistente de subsanación la
 * reutiliza para los archivos de su borrador.
 */
export function ProtocolFileRowView({ filename, caption, metadata, openLabel, onOpen, longPress, onView, viewLabel, onDownload, downloadLabel, downloading = false, menuItems = [], menuLabel, menuTriggerRef, menuDisabled = false }: {
  /** Nombre real del archivo; base del icono y del nombre visible. */
  filename: string
  /** Texto sobre el nombre; por ejemplo, el documento solicitado. */
  caption?: ReactNode
  /** Línea de metadatos (badges, tamaño, fecha…). */
  metadata?: ReactNode
  /** Nombre accesible del botón que ocupa la fila. */
  openLabel: string
  onOpen: () => void
  longPress?: LongPressHandlers
  onView?: () => void
  viewLabel?: string
  onDownload?: () => void
  downloadLabel?: string
  downloading?: boolean
  menuItems?: DropdownItem[]
  menuLabel?: string
  menuTriggerRef?: Ref<HTMLButtonElement>
  menuDisabled?: boolean
}) {
  const optionsLabel = menuLabel ?? `Opciones de ${filename}`
  return (
    <Stack gap={3} className="ex-protocolo-file-row">
      <Button data-slot="button" tone="plain"
        type="button"
        className="ex-protocolo-file-row__open"
        aria-label={openLabel}
        {...(longPress ?? {})}
        onClick={onOpen}
      >
        <FileVisual name={filename} />
        <span className="ex-protocolo-file-row__name">
          {caption != null && <span className="ex-protocolo-file-row__caption">{caption}</span>}
          <span className="ex-protocolo-file-row__filename">{filename}</span>
          <span className="ex-protocolo-file-row__metadata">{metadata}</span>
        </span>
      </Button>
      <Stack direction="row" gap={2} className="ex-protocolo-file-row__actions">
        {onView && (
          <IconButton data-slot="button" icon="sh-eye" className="ex-protocolo-file-row__icon"
            aria-label={viewLabel ?? `Ver ${filename}`} title={viewLabel ?? `Ver ${filename}`} onClick={onView} />
        )}
        {onDownload && (
          <IconButton data-slot="button" icon="sh-export" className="ex-protocolo-file-row__icon"
            aria-label={downloadLabel ?? `Descargar ${filename}`} title={downloadLabel ?? `Descargar ${filename}`}
            disabled={downloading} onClick={onDownload} />
        )}
        {menuItems.length > 0 && (
          <DropdownMenu label={optionsLabel}
            trigger={<IconButton data-slot="button" icon="sh-more" className="ex-protocolo-file-row__icon" aria-label={optionsLabel} title={optionsLabel} ref={menuTriggerRef} disabled={menuDisabled} />}
            items={menuItems}
          />
        )}
      </Stack>
    </Stack>
  )
}
