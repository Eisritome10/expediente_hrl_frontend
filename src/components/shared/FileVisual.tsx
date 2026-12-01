import { File, FileArchive, FileImage, FileSpreadsheet, FileText, FileType } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Representación única de adjuntos: mismo SVG, etiqueta y color en todos los flujos. */
export function FileVisual({ name, className }: { name: string; className?: string }) {
  const extension = name.split('.').at(-1)?.toLowerCase() ?? ''
  const image = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extension)
  const word = ['doc', 'docx'].includes(extension)
  const sheet = ['xls', 'xlsx', 'csv'].includes(extension)
  const archive = ['zip', 'rar', '7z'].includes(extension)
  const Icon = image ? FileImage : word ? FileType : sheet ? FileSpreadsheet : archive ? FileArchive : ['pdf', 'txt'].includes(extension) ? FileText : File
  return <span aria-hidden="true" className={cn('grid w-14 shrink-0 justify-items-center gap-1 p-2', extension === 'pdf' ? 'bg-danger-soft text-danger-foreground' : image ? 'bg-success-soft text-success-foreground' : 'bg-info-soft text-info-foreground', className)}>
    <Icon className="size-7" /><span className="max-w-full truncate text-2xs font-semibold uppercase">{extension || 'Archivo'}</span>
  </span>
}
