import { useState, useRef, useLayoutEffect, useEffect, type ReactNode, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Button, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { SharedDialogBody } from '@/components/shared/SharedDialogBody'
import { useIsMobile } from '@/hooks/use-mobile'

export function ListFiltersPanel<T>({ value, clearedValue, activeCount, onApply, ariaLabel, description, canApply, iconOnly = false, children }: {
  value: T
  clearedValue: T
  activeCount: number
  onApply(value: T): void
  ariaLabel: string
  description: string
  canApply?(draft: T): boolean
  iconOnly?: boolean
  children(draft: T, setDraft: (value: T) => void): ReactNode
}) {
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<CSSProperties>({})
  useLayoutEffect(() => {
    if (!open || isMobile) return
    const place = () => {
      const trigger = triggerRef.current
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const gutter = parseFloat(getComputedStyle(trigger).getPropertyValue('--space-2')) || 8
      const width = Math.min(20 * parseFloat(getComputedStyle(document.documentElement).fontSize), window.innerWidth - gutter * 2)
      const top = Math.min(rect.bottom + gutter, window.innerHeight - gutter)
      setPosition({ top, left: Math.max(gutter, Math.min(rect.right - width, window.innerWidth - width - gutter)),
        width, maxHeight: Math.max(0, window.innerHeight - top - gutter) })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open, isMobile])
  useEffect(() => {
    if (!open || isMobile) return
    const outside = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element) || panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      if (target.closest('.hrl-portal, [role="listbox"], .hrl-toast, .ex-notify-host')) return
      setDraft(value)
      setOpen(false)
    }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open, isMobile, value])
  function handleOpenChange(next: boolean) {
    setDraft(value)
    setOpen(next)
  }
  function apply(next: T) {
    onApply(next)
    setDraft(value)
    setOpen(false)
  }
  const close = () => handleOpenChange(false)
  const trigger = (
    <Button ref={triggerRef} data-slot="list-filters-trigger" type="button" tone="ghost" icon="sh-lines"
      className={iconOnly ? 'ex-list-toolbar__icon-button ex-list-toolbar__filters-button' : undefined}
      aria-haspopup="dialog" aria-expanded={open} onClick={() => handleOpenChange(!open)}
      title={iconOnly ? 'Filtros' : undefined}
      aria-label={activeCount > 0 ? `Filtros (${activeCount} activos)` : 'Filtros'}>
      {!iconOnly && 'Filtros'}
      {activeCount > 0 && <span className={`ex-filters__count${iconOnly ? ' ex-filters__count--floating' : ''}`}>{activeCount}</span>}
    </Button>
  )
  const fields = children(draft, setDraft)
  const actions = <>
    <Button type="button" tone="plain" onClick={() => apply(clearedValue)}>Limpiar filtros</Button>
    <Button type="button" disabled={canApply ? !canApply(draft) : false} onClick={() => apply(draft)}>Aplicar</Button>
  </>
  return <>
    {trigger}
    {open && (isMobile ? <FormDialog variant="sheet" title="Filtros"
      description={<span className="hrl-oculto-visual">{description}</span>} onClose={close}
      footer={<Stack direction="row" justify="between" gap={2} data-slot="list-filter-actions">{actions}</Stack>}>
      {fields}
    </FormDialog> : createPortal(
      <div ref={panelRef} className="hrl-portal ex-filters-panel" role="dialog" aria-label={ariaLabel}
        style={position} onSubmit={(event) => event.stopPropagation()}>
        <SharedDialogBody onClose={close} describedBy={null}>
          {fields}
          <Stack direction="row" align="center" justify="between" gap={2} data-slot="list-filter-actions">{actions}</Stack>
        </SharedDialogBody>
      </div>, document.body))}
  </>
}
