import { FileVisual } from '@/components/shared/FileVisual'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import { Upload, CheckCircle2, LoaderCircle, X } from 'lucide-react'

export interface ProtocolFileInputProps {
  label: string
  value: File | null
  onChange: (file: File | null) => void
  disabled?: boolean
  uploading?: boolean
  slot?: 'protocol' | 'attachment'
}

export function ProtocolFileInput({ label, value, onChange, disabled = false, uploading = false, slot = 'attachment' }: ProtocolFileInputProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const previewRef = useRef<HTMLImageElement>(null)
  const isImage = Boolean(value && /\.(jpg|jpeg|png|webp)$/i.test(value.name))
  useEffect(() => {
    if (!value || !/\.(jpg|jpeg|png|webp)$/i.test(value.name)) return
    const url = URL.createObjectURL(value)
    if (previewRef.current) previewRef.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [value])
  const locked = disabled || uploading
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <p id={`${id}-help`} className="text-xs text-muted-foreground">{slot === 'protocol' ? 'PDF o DOCX, hasta 20 MB.' : 'JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB.'}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-3 border border-dashed border-border bg-muted/40 p-4">
        <Upload aria-hidden="true" className="size-6 shrink-0 text-muted-foreground" />
        <Button type="button" variant="outline" disabled={locked} className="min-h-11" aria-label={`${value ? 'Cambiar archivo' : 'Seleccionar archivo'}: ${label}`} onClick={() => inputRef.current?.click()}>{value ? 'Cambiar archivo' : 'Seleccionar archivo'}</Button>
        <Input ref={inputRef} id={id} type="file" accept={slot === 'protocol' ? '.pdf,.docx' : '.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt'} disabled={locked} className="sr-only"
        aria-invalid={Boolean(error)} aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          // El valor se conserva en la prop; limpiar el input permite elegir el mismo archivo.
          event.currentTarget.value = ''
          if (!file) return
          const message = validateProtocolFile(file, slot)
          setError(message)
          if (!message) onChange(file)
        }} />
      </div>
      {value && <div className="flex min-w-0 items-start gap-3 border border-border bg-card p-4" aria-live="polite" aria-busy={uploading}>
        <div className="grid shrink-0 gap-2"><FileVisual name={value.name} />{isImage && <img ref={previewRef} alt={`Vista previa: ${value.name}`} className="h-16 w-14 border border-border object-cover" />}</div>
        <div className="grid min-w-0 flex-1 gap-1"><p className="font-medium [overflow-wrap:anywhere]">{value.name}</p><p className="text-xs text-muted-foreground">{value.size < 1024 * 1024 ? `${Math.max(1, Math.ceil(value.size / 1024))} KB` : `${(value.size / 1024 / 1024).toFixed(1)} MB`}</p>
          <p className="flex items-center gap-2 text-xs">{uploading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" /> : <CheckCircle2 aria-hidden="true" className="size-4 text-success-foreground" />}{uploading ? 'Subiendo documento…' : 'Seleccionado. Se subirá al enviar.'}</p>
        </div>
      </div>}
      {(value || error) && <Button type="button" variant="ghost" disabled={locked} aria-label={`Quitar selección: ${label}`} onClick={() => {
        setError(null)
        if (value) onChange(null)
        if (inputRef.current) { inputRef.current.value = ''; inputRef.current.focus() }
      }}><X aria-hidden="true" />Quitar selección</Button>}
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-danger-foreground">{error}</p>}
    </div>
  )
}
