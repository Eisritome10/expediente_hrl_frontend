import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { MouseEvent, PointerEvent } from 'react'

export interface LongPressOptions {
  /** Milisegundos que hay que mantener presionado. Por defecto 500. */
  delayMs?: number
  /** Desplazamiento máximo (px, en x o y) antes de cancelar, p. ej. al hacer scroll. Por defecto 10. */
  moveTolerancePx?: number
  /** Desactiva el gesto sin alterar el orden de los hooks. Por defecto false. */
  disabled?: boolean
}

export interface LongPressHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void
  onPointerMove: (event: PointerEvent<HTMLElement>) => void
  onPointerUp: (event: PointerEvent<HTMLElement>) => void
  onPointerLeave: (event: PointerEvent<HTMLElement>) => void
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void
  onContextMenu: (event: MouseEvent<HTMLElement>) => void
  onClickCapture: (event: MouseEvent<HTMLElement>) => void
}

/**
 * Detecta una pulsación larga mediante eventos de puntero (touch y mouse) y
 * devuelve los handlers que hay que aplicar al elemento.
 */
export function useLongPress(onLongPress: () => void, options?: LongPressOptions): LongPressHandlers {
  const { delayMs = 500, moveTolerancePx = 10, disabled = false } = options ?? {}
  const timerRef = useRef<number | null>(null)
  const startRef = useRef<{ x: number; y: number } | null>(null)
  const firedRef = useRef(false)
  const callbackRef = useRef(onLongPress)

  useEffect(() => {
    callbackRef.current = onLongPress
  }, [onLongPress])

  const clear = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
    }
    timerRef.current = null
    startRef.current = null
  }, [])

  useEffect(() => {
    if (disabled) clear()
  }, [clear, disabled])

  useEffect(() => clear, [clear])

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (disabled) return
      if (event.pointerType === 'mouse' && event.button !== 0) return

      firedRef.current = false
      clear()
      startRef.current = { x: event.clientX, y: event.clientY }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        startRef.current = null
        firedRef.current = true
        callbackRef.current()
      }, delayMs)
    },
    [clear, delayMs, disabled],
  )

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const start = startRef.current
      if (!start) return

      const dx = event.clientX - start.x
      const dy = event.clientY - start.y
      if (Math.abs(dx) > moveTolerancePx || Math.abs(dy) > moveTolerancePx) clear()
    },
    [clear, moveTolerancePx],
  )

  const handlePointerEnd = useCallback(() => {
    clear()
  }, [clear])

  const handleContextMenu = useCallback((event: MouseEvent<HTMLElement>) => {
    if (timerRef.current !== null || firedRef.current) event.preventDefault()
  }, [])

  const handleClickCapture = useCallback((event: MouseEvent<HTMLElement>) => {
    if (!firedRef.current) return

    firedRef.current = false
    event.preventDefault()
    event.stopPropagation()
  }, [])

  return useMemo<LongPressHandlers>(
    () => ({
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerLeave: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onContextMenu: handleContextMenu,
      onClickCapture: handleClickCapture,
    }),
    [handleClickCapture, handleContextMenu, handlePointerDown, handlePointerEnd, handlePointerMove],
  )
}
