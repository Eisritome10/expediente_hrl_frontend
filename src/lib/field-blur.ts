import type { FocusEvent } from 'react'

let interaction = 0
let lastInteraction: 'pointer' | 'key' | 'input' | undefined
let pointerTarget: EventTarget | null = null
let lastKey = ''
const focusedAt = new WeakMap<EventTarget, number>()

// Capture precedes React/Radix focus handling, including events inside portals.
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (event) => {
    interaction++
    lastInteraction = 'pointer'
    pointerTarget = event.target
  }, true)
  window.addEventListener('keydown', (event) => {
    interaction++
    lastInteraction = 'key'
    lastKey = event.key
  }, true)
  window.addEventListener('input', () => {
    interaction++
    lastInteraction = 'input'
  }, true)
  window.addEventListener('focusin', (event) => {
    if (event.target) focusedAt.set(event.target, interaction)
  }, true)
}

const controls = 'input, textarea, select, button[role="combobox"], button[role="switch"], button[role="checkbox"], button[role="radio"], [data-slot="select-trigger"], [data-slot="date-picker-trigger"], [data-combobox-trigger], button[data-slot="combobox-chip-remove"]'
const dismiss = '.hrl-modal__cerrar, [data-form-dismiss], [data-slot="dialog-close"], [data-slot="sheet-close"], [data-slot="dialog-overlay"], [data-slot="sheet-overlay"], a[href]'

export function ignoreNonUserBlur(event: FocusEvent) {
  const target = event.target
  if (!(target instanceof Element) || !target.matches(controls)) return
  const destination = event.relatedTarget ?? (lastInteraction === 'pointer' ? pointerTarget : null)
  if (document.activeElement === target
    || focusedAt.get(target) === interaction
    || (lastInteraction === 'key' && lastKey === 'Escape')
    || (destination instanceof Element && (destination.closest(dismiss) || destination.matches('.hrl-modal-overlay')))) {
    event.stopPropagation()
  }
}
