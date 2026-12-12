import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Badge, Button, Icon, IconButton, Stack } from '@hrl/core-ui'
import { SelectionDialog } from '@/components/shared/SelectionDialog'
import type { SelectionDialogOption } from '@/components/shared/SelectionDialog'
import { useAuth } from '@/hooks/useAuth'
import { RequestableDocumentFormDialog } from '@/pages/requestable-documents/RequestableDocumentFormDialog'
import type { RequestableDocument } from '@/types/entities'
import {
  REQUESTED_DOCUMENTS_MAX, addRequestedName, blockedNameMessage, blockedNameReason, normalizeRequestedName,
  offerableRequestNames, removeRequestedName, renameRequestedName,
} from '@/features/protocolos/components/review-wizard-model'
import type { RequestedNameBlocklist } from '@/features/protocolos/components/review-wizard-model'

interface RequestedDocumentsEditorProps {
  id?: string
  value: string[]
  onChange: (list: string[]) => void
  suggestions: RequestableDocument[]
  showError: boolean
  disabled?: boolean
  blocklist?: RequestedNameBlocklist
  maxItems?: number
}

type SelectionMessage = { text: string }

function nameKey(name: string) {
  return normalizeRequestedName(name).normalize('NFD').replace(/\p{M}/gu, '')
}

export function RequestedDocumentsEditor({ id: controlId, value, onChange, suggestions, showError,
  disabled = false, blocklist, maxItems = REQUESTED_DOCUMENTS_MAX }: RequestedDocumentsEditorProps) {
  const generatedId = useId()
  const id = controlId ?? generatedId
  const { user } = useAuth()
  const userRoles = user?.roles ?? (user?.role ? [user.role] : [])
  const canCreateCatalog = userRoles.includes('SUPERADMIN') || userRoles.includes('ADMIN')
  const [open, setOpen] = useState(false)
  const [catalogDialog, setCatalogDialog] = useState<{ open: boolean } | null>(null)
  const [selectionMessage, setSelectionMessage] = useState<SelectionMessage | null>(null)
  const [typed, setTyped] = useState('')
  const [notice, setNotice] = useState<{ message: string } | null>(null)
  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timeout)
  }, [notice])
  const emptyError = showError && value.length === 0
  const limit = maxItems ?? REQUESTED_DOCUMENTS_MAX
  const limitReached = value.length >= limit
  const suggestionByKey = new Map(suggestions.map((suggestion) => [nameKey(suggestion.name), suggestion]))
  const optionNames = offerableRequestNames([...suggestions.map((suggestion) => suggestion.name),
    ...value.filter((item) => !suggestionByKey.has(nameKey(item)))], value, blocklist)
  const selectedIds = value.map(nameKey)
  const options: SelectionDialogOption[] = optionNames.map((optionName) => ({
    id: nameKey(optionName),
    label: optionName,
  }))
  const typedTrimmed = typed.trim()
  const typedReason = typedTrimmed && blocklist ? blockedNameReason(typedTrimmed, blocklist) : null
  const typedSelected = typedTrimmed ? value.some((item) => nameKey(item) === nameKey(typedTrimmed)) : false
  const blockedHint = typedReason && !typedSelected ? blockedNameMessage(typedReason, typedTrimmed) : null

  function openDialog() {
    if (disabled) return
    setSelectionMessage(null)
    setOpen(true)
  }

  function closeDialog() {
    setOpen(false)
    setSelectionMessage(null)
    setTyped('')
  }

  function openCatalogDialog() {
    closeDialog()
    setTimeout(() => {
      setCatalogDialog({ open: true })
    }, 0)
  }

  /** Una sola banda de estado en el pie del modal de selección. */
  function commitName(candidate: string): boolean {
    if (disabled) return false
    const result = limit === 1 && value.length > 0
      ? renameRequestedName(value, 0, candidate, blocklist)
      : addRequestedName(value, candidate, blocklist, limit)
    if (result.error) {
      setSelectionMessage({ text: result.error })
      return false
    }
    onChange(result.list)
    setSelectionMessage(null)
    return true
  }

  function toggle(optionId: string) {
    if (disabled) return
    if (optionId.startsWith('custom:')) {
      if (commitName(optionId.slice('custom:'.length))) setNotice({ message: 'Documento agregado.' })
      return
    }
    const index = value.findIndex((item) => nameKey(item) === optionId)
    if (index >= 0) {
      const result = removeRequestedName(value, index)
      if (result.error) {
        setSelectionMessage({ text: result.error })
        return
      }
      onChange(result.list)
      setSelectionMessage(null)
      setNotice({ message: 'Documento quitado.' })
      return
    }
    const optionName = optionNames.find((item) => nameKey(item) === optionId) ?? optionId
    if (commitName(optionName)) setNotice({ message: 'Documento agregado.' })
  }

  function removeChip(index: number) {
    if (disabled) return
    const result = removeRequestedName(value, index)
    if (result.error) return
    onChange(result.list)
    setNotice({ message: 'Documento quitado.' })
  }

  return <Stack gap={2} role="group" aria-label={maxItems === 1 ? 'Documento a agregar' : 'Documentos a agregar'} aria-invalid={emptyError || undefined}
    aria-describedby={`${id}-status`} className="ex-review-documents">
      <Stack direction="row" wrap align="center" gap={1} data-slot="multi-combobox"
        aria-invalid={emptyError || undefined} className="ex-combobox-chips">
        {value.map((item, index) => <Badge key={`${index}:${item}`} tone="none" label={
          <Stack direction="row" align="center" gap={1} className="ex-combobox-chip">
            <span data-slot="combobox-chip-label" className="ex-combobox-chip-label">{item}</span>
            <IconButton data-slot="combobox-chip-remove" icon="sh-close" disabled={disabled}
              aria-label={`Quitar ${item}`} onClick={() => removeChip(index)} />
          </Stack>
        } />)}
        <Button id={id} type="button" tone="plain"
          role="combobox" data-combobox-trigger aria-haspopup="dialog" aria-expanded={open}
          disabled={disabled} aria-invalid={emptyError || undefined}
          aria-label={`Agregar ${maxItems === 1 ? 'Documento a agregar' : 'Documentos a agregar'}: ${value.length ? value.join(', ') : 'Agregar documento...'}`}
          className="ex-combobox-trigger ex-combobox-trigger--multiple"
          onClick={openDialog}>
          <Icon name="sh-plus" size={16} />{value.length ? 'Agregar' : 'Agregar documento...'}
        </Button>
      </Stack>
      {open && <SelectionDialog
        title={maxItems === 1 ? 'Agregar documento' : 'Agregar documentos'}
        options={options}
        selectedIds={selectedIds}
        multiple
        disabled={disabled}
        error={selectionMessage?.text ?? blockedHint ?? null}
        customOption={(text) => {
          if (blocklist && blockedNameReason(text, blocklist) !== null) return null
          return {
            id: `custom:${text}`,
            label: `Agregar «${text}»`,
            icon: 'sh-plus',
            custom: true,
            disabled: disabled || limitReached,
          }
        }}
        onQueryChange={setTyped}
        createLabel={canCreateCatalog ? 'Crear en catálogo' : undefined}
        onCreateNew={canCreateCatalog ? openCatalogDialog : undefined}
        onToggle={toggle}
        onClose={closeDialog}
      />}
      {canCreateCatalog && catalogDialog?.open && createPortal(
        <RequestableDocumentFormDialog
          open={catalogDialog.open}
          variant="dialog"
          requestableDocument={null}
          onClose={() => {
            setCatalogDialog(null)
            setTimeout(() => setOpen(true), 0)
          }}
          onCreated={(created) => {
            if (commitName(created.name)) setNotice({ message: 'Documento creado y agregado.' })
          }}
        />,
        document.body,
      )}
    <div id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true" className="ex-review-status">
      {notice?.message && <p className="ex-review-note">{notice.message}</p>}
    </div>
  </Stack>
}
