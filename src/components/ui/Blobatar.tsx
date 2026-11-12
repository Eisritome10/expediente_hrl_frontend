import { Blobatar as BlobatarPrimitive } from '@blobatar/react'
import 'blobatar/motion.css'
import { cn } from '@/lib/cn'

export interface BlobatarProps {
  /** Semilla determinista: usar siempre el id de la entidad, nunca el nombre visible. */
  seed: string
  /** Lado en px. */
  size?: number
  className?: string
}

export function Blobatar({ seed, size = 32, className }: BlobatarProps) {
  return (
    <BlobatarPrimitive
      name={seed}
      size={size}
      background="squircle"
      animate="hover"
      className={cn('shrink-0', className)}
    />
  )
}
