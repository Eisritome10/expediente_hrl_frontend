import { Icon, cx } from '@hrl/core-ui'

/** Representación única de adjuntos: mismo SVG, etiqueta y color en todos los flujos. */
export function FileVisual({ name, className }: { name: string; className?: string }) {
  const extension = name.split('.').at(-1)?.toLowerCase() ?? ''
  const image = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extension)
  const word = ['doc', 'docx'].includes(extension)
  const sheet = ['xls', 'xlsx', 'csv'].includes(extension)
  const archive = ['zip', 'rar', '7z'].includes(extension)
  const icon = sheet ? 'sh-table' : archive ? 'sh-box' : 'sh-doc'
  // Word, TXT y las demás extensiones comparten el documento del kit.
  const document = word || ['pdf', 'txt'].includes(extension)
  return <span aria-hidden="true" className={cx('ex-file-visual', extension === 'pdf' ? 'ex-file-visual--pdf' : image ? 'ex-file-visual--image' : 'ex-file-visual--other', className)}>
    <Icon name={document ? 'sh-doc' : icon} size={28} /><span className="ex-file-visual__extension">{extension || 'Archivo'}</span>
  </span>
}
