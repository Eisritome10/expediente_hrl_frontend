import { useId, useRef, useState } from 'react'
import { Button, Stack } from '@hrl/core-ui'

/** Campo de detalle opcional de la subsanación con revelación progresiva. */
export function CorrectionDetailField({
  detail,
  onDetailChange,
  detailMaxLength = 2000,
  requiresDetailOpen,
  disabled = false,
}: {
  detail: string
  onDetailChange: (value: string) => void
  detailMaxLength?: number
  requiresDetailOpen: boolean
  disabled?: boolean
}) {
  const baseId = useId()
  const detailId = `${baseId}-detail`
  const detailPanelId = `${baseId}-detail-panel`
  const detailHintId = `${baseId}-detail-hint`
  const counterId = `${baseId}-counter`
  const panelRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [detailExpanded, setDetailExpanded] = useState(false)
  const tooLong = detail.trim().length > detailMaxLength
  const isDetailVisible = requiresDetailOpen || detailExpanded || detail.trim().length > 0 || tooLong
  const detailHint = `Opcional. Describe qué corregiste y por qué. Máximo ${detailMaxLength} caracteres.`

  function handleExpand() {
    setDetailExpanded(true)
    requestAnimationFrame(() => {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      textareaRef.current?.focus({ preventScroll: true })
    })
  }

  return isDetailVisible ? (
    <div ref={panelRef}>
      <Stack as="div" gap={2} id={detailPanelId} className="ex-correction-section">
      <div className="ex-correction-detail__header">
        <label htmlFor={detailId} className="ex-correction-heading">Detalle de la corrección (opcional)</label>
        {!requiresDetailOpen && detail.trim().length === 0 && (
          <Button type="button" tone="ghost" size="sm" disabled={disabled} onClick={() => setDetailExpanded(false)}>
            Ocultar
          </Button>
        )}
      </div>
      <p id={detailHintId} className="ex-correction-detail__hint">{detailHint}</p>
      {/* hrl-nativo: el kit no tiene textarea; conserva id, maxLength y aria-describedby. */}
      <textarea
        ref={textareaRef}
        data-slot="textarea"
        className="ex-textarea ex-correction-detail"
        id={detailId}
        value={detail}
        onChange={(event) => onDetailChange(event.target.value)}
        maxLength={detailMaxLength}
        rows={3}
        disabled={disabled}
        aria-describedby={`${detailHintId} ${counterId}`}
      />
      <p id={counterId} className="ex-correction-muted ex-correction-detail__counter">{detail.length}/{detailMaxLength}</p>
      {tooLong && <p role="alert" className="ex-correction-error">El detalle admite como máximo {detailMaxLength} caracteres.</p>}
      </Stack>
    </div>
  ) : (
    <Button
      type="button"
      tone="ghost"
      icon="sh-plus"
      className="ex-correction-detail-toggle"
      aria-expanded={false}
      aria-controls={detailPanelId}
      disabled={disabled}
      onClick={handleExpand}
    >
      Agregar comentario para el comité (opcional)
    </Button>
  )
}
