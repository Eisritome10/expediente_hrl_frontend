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
export function FilePreviewButton({ protocolId, scope, file, variant = 'ghost', className }: {
  protocolId: string
  scope: ProtocolFilesScope
  file: ProtocolFile
  variant?: ButtonVariant
  className?: string
}) {
  const load = useCallback(() => downloadProtocolFile(protocolId, file.id, scope), [protocolId, file.id, scope])
  return <FileViewButton name={file.originalName} load={load} variant={variant} className={className} file={file.kind === 'REVIEW_REPORT' ? file : undefined} showUploadedBy={scope === 'staff'} />
}

/** Abre el visor modal según el tipo de archivo (imagen, PDF, texto o DOCX). */
export function FileViewButton({ name, load, variant = 'ghost', className, file, showUploadedBy, label = 'Ver' }: {
  name: string
  label?: string
  file?: ProtocolFile
  showUploadedBy?: boolean
  load: () => Promise<Blob>
  variant?: ButtonVariant
  className?: string
}) {
  const [open, setOpen] = useState(false)
  if (viewerKind(name) === null) return null
  return <>
    <Button data-slot="button" type="button" tone={buttonTones[variant ?? 'default']} size="sm" className={cx('ex-protocolo-files__action', className)} onClick={() => setOpen(true)} aria-label={`Ver ${name}`}><Icon name="sh-eye" />{label}</Button>
    {open && <FileViewerDialog name={name} title={file ? 'Informe del comité' : undefined} file={file} showUploadedBy={showUploadedBy} load={load} onClose={() => setOpen(false)} />}
  </>
}
