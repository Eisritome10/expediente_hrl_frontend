import { Button, Icon, cx } from '@hrl/core-ui'
import { useCallback, useState } from 'react'
import { downloadProtocolFile, type ProtocolFilesScope } from '@/api/protocol-files'
import type { ProtocolFile } from '@/types/entities'
import { FileViewerDialog } from './FileViewerDialog'
import { viewerKind } from './protocol-file-rules'

type ButtonVariant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'warning' | 'info' | 'link' | null
const buttonTones = {
  default: 'cta', destructive: 'danger', outline: 'ghost', secondary: 'ghost',
  ghost: 'plain', warning: 'ghost', info: 'blue', link: 'link',
} as const

/** El archivo privado solo se descarga cuando el usuario solicita verlo. */
export function FilePreviewButton({ protocolId, scope, file, variant = 'ghost', className, iconOnly = false, ariaLabel }: {
  protocolId: string
  scope: ProtocolFilesScope
  file: ProtocolFile
  variant?: ButtonVariant
  className?: string
  iconOnly?: boolean
  ariaLabel?: string
}) {
  const load = useCallback(() => downloadProtocolFile(protocolId, file.id, scope), [protocolId, file.id, scope])
  return <FileViewButton name={file.originalName} load={load} variant={variant} className={className} file={file.kind === 'REVIEW_REPORT' ? file : undefined} showUploadedBy={scope === 'staff'} iconOnly={iconOnly} ariaLabel={ariaLabel} />
}

/** Abre el visor modal según el tipo de archivo (imagen, PDF, texto o DOCX). */
export function FileViewButton({ name, load, variant = 'ghost', className, file, showUploadedBy, label = 'Ver', iconOnly = false, ariaLabel }: {
  name: string
  label?: string
  file?: ProtocolFile
  showUploadedBy?: boolean
  load: () => Promise<Blob>
  variant?: ButtonVariant
  className?: string
  iconOnly?: boolean
  ariaLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const accessibleName = ariaLabel ?? `Ver ${name}`
  if (viewerKind(name) === null) return null
  return <>
    <Button data-slot="button" type="button" tone={buttonTones[variant ?? 'default']} size="sm" className={cx('ex-protocolo-files__action', iconOnly && 'ex-protocolo-files__action--icon', className)} onClick={() => setOpen(true)} aria-label={accessibleName} title={iconOnly ? accessibleName : undefined}><Icon name="sh-eye" />{iconOnly ? null : label}</Button>
    {open && <FileViewerDialog name={name} title={file ? 'Informe del comité' : undefined} file={file} showUploadedBy={showUploadedBy} load={load} onClose={() => setOpen(false)} />}
  </>
}
