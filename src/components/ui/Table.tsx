import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode, type TdHTMLAttributes, type ThHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import {
  Table as TablePrimitive,
  TableHeader as TableHeaderPrimitive,
  TableBody as TableBodyPrimitive,
  TableRow as TableRowPrimitive,
  TableHead as TableHeadPrimitive,
  TableCell as TableCellPrimitive,
} from '@/components/shadcn/table'
import { Skeleton } from '@/components/ui/Skeleton'

/**
 * En pantallas angostas cada fila pasa a ser una tarjeta apilada (ver `.responsive-table` en index.css).
 * Cada celda recibe como etiqueta el texto de su columna, para que se lea "Expediente: 123" y no un valor suelto.
 */
export function Table({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLTableElement>(null)

  useLayoutEffect(() => {
    const table = ref.current
    if (!table) return
    const labels = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent?.trim() ?? '')
    table.querySelectorAll('tbody tr').forEach((row) => {
      Array.from(row.children).forEach((cell, index) => {
        // La columna de acciones (iconos) no necesita etiqueta: se alinea a la derecha de la tarjeta.
        const label = labels[index]
        if (label && label.toLowerCase() !== 'acciones') cell.setAttribute('data-label', label)
      })
    })
  })

  return (
    <TablePrimitive
      ref={ref}
      className="responsive-table min-w-full"
      containerClassName="rounded-xl border border-border bg-card shadow-sm"
    >
      {children}
    </TablePrimitive>
  )
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <TableHeaderPrimitive>
      <TableRowPrimitive>{children}</TableRowPrimitive>
    </TableHeaderPrimitive>
  )
}

export function TableTh({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <TableHeadPrimitive className={className} {...props} />
}

export function TableBody({ children }: { children: ReactNode }) {
  return <TableBodyPrimitive>{children}</TableBodyPrimitive>
}

export function TableRow({
  children,
  className,
  ...props
}: { children: ReactNode; className?: string } & HTMLAttributes<HTMLTableRowElement>) {
  return (
    <TableRowPrimitive className={className} {...props}>
      {children}
    </TableRowPrimitive>
  )
}

export function TableTd({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <TableCellPrimitive className={cn('whitespace-normal', className)} {...props} />
}

export function TableSkeletonRows({ rows, columns }: { rows: number; columns: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <TableRow key={rowIndex}>
          {Array.from({ length: columns }).map((__, colIndex) => (
            <TableTd key={colIndex}>
              <Skeleton className="h-4 w-full max-w-32" />
            </TableTd>
          ))}
        </TableRow>
      ))}
    </>
  )
}

export function TableEmptyState({ colSpan, message, action }: { colSpan: number; message: string; action?: ReactNode }) {
  return (
    <TableRow>
      <TableTd colSpan={colSpan} className="px-4 py-12 text-center">
        <p className="text-sm text-text-muted">{message}</p>
        {action && <div className="mt-3 flex justify-center">{action}</div>}
      </TableTd>
    </TableRow>
  )
}
