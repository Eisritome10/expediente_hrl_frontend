import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Badge, Button, Icon, IconButton, Stack } from '@hrl/core-ui'
import { SelectionDialog } from '@/components/shared/SelectionDialog'
import type { SelectionDialogOption } from '@/components/shared/SelectionDialog'
import { useAuth } from '@/hooks/useAuth'
import { RequestableDocumentFormDialog } from '@/pages/requestable-documents/RequestableDocumentFormDialog'
import type { RequestableDocument } from '@/types/entities'
import type { RepeatableDocument } from '@/features/protocolos/components/document-repeat'
import { useRepeatedDocumentConfirm } from '@/features/protocolos/hooks/useRepeatedDocumentConfirm'
import {
  REQUESTED_DOCUMENTS_MAX, addRequestedName, normalizeRequestedName,
  removeRequestedName, renameRequestedName, repeatedRequestCandidate,
} from '@/features/protocolos/components/review-wizard-model'

interface RequestedDocumentsEditorProps {
  id?: string
  value: string[]
  onChange: (list: string[]) => void
  suggestions: RequestableDocument[]
  showError: boolean
  disabled?: boolean
  /** Documentos vigentes del protocolo para confirmar un nombre repetido. */
  existing?: readonly RepeatableDocument[]
  /** Nombres ya pedidos en otras observaciones pendientes. */
  pendingNames?: readonly string[]
  maxItems?: number
  /** Exige el documento cuando la tarjeta que lo contiene está activa. */
  required?: boolean
}

type SelectionMessage = { text: string }

function nameKey(name: string) {
  return normalizeRequestedName(name).normalize('NFD').replace(/\p{M}/gu, '')
}

export function RequestedDocumentsEditor({ id: controlId, value, onChange, suggestions, showError,
  disabled = false, existing = [], pendingNames = [], maxItems = REQUESTED_DOCUMENTS_MAX, required = false }: RequestedDocumentsEditorProps) {
  const generatedId = useId()
  const id = controlId ?? generatedId
  const { confirmRepeated, dialog } = useRepeatedDocumentConfirm()
  const { user } = useAuth()
  const userRoles = user?.roles ?? (user?.role ? [user.role] : [])
  const canCreateCatalog = userRoles.some((role) => ['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI'].includes(role))
  const [open, setOpen] = useState(false)
  const [catalogDialog, setCatalogDialog] = useState<{ open: boolean } | null>(null)
  const [selectionMessage, setSelectionMessage] = useState<SelectionMessage | null>(null)
  const [notice, setNotice] = useState<{ message: string } | null>(null)
  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timeout)
  }, [notice])
  const emptyError = showError && value.length === 0
  const limit = maxItems ?? REQUESTED_DOCUMENTS_MAX
  const suggestionByKey = new Map(suggestions.map((suggestion) => [nameKey(suggestion.name), suggestion]))
  const optionNames = [...suggestions.map((suggestion) => suggestion.name),
    ...value.filter((item) => !suggestionByKey.has(nameKey(item)))]
  const selectedIds = value.map(nameKey)
  const options: SelectionDialogOption[] = optionNames.map((optionName) => ({
    id: nameKey(optionName),
    label: optionName,
  }))

  function openDialog() {
    if (disabled) return
    setSelectionMessage(null)
    setOpen(true)
  }

  function closeDialog() {
    setOpen(false)
    setSelectionMessage(null)
  }

  function openCatalogDialog() {
    closeDialog()
    setTimeout(() => {
      setCatalogDialog({ open: true })
    }, 0)
  }

  /** Una sola banda de estado en el pie del modal de selección. */
  async function commitName(candidate: string): Promise<boolean> {
    if (disabled) return false
    const result = limit === 1 && value.length > 0
      ? renameRequestedName(value, 0, candidate)
      : addRequestedName(value, candidate, limit)
    if (result.error) {
      setSelectionMessage({ text: result.error })
      return false
    }
    const alreadySelected = value.some((item) => nameKey(item) === nameKey(candidate))
    const repeated = alreadySelected ? null : repeatedRequestCandidate(candidate, existing, pendingNames)
    if (repeated) {
      // El diálogo se monta en un portal y el selector se oculta mientras tanto,
      // para no superponer dos modales.
      if (open) setOpen(false)
      const confirmed = await confirmRepeated(repeated.label, repeated.source)
      if (open) setOpen(true)
      if (!confirmed) return false
    }
    onChange(result.list)
    setSelectionMessage(null)
    return true
  }

  function commitOnSelect(candidate: string, message: string) {
    void commitName(candidate).then((committed) => {
      if (committed) setNotice({ message })
    })
  }

  function toggle(optionId: string) {
    if (disabled) return
    if (optionId.startsWith('custom:')) {
      commitOnSelect(optionId.slice('custom:'.length), 'Documento agregado.')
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
    commitOnSelect(optionName, 'Documento agregado.')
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
          disabled={disabled} aria-invalid={emptyError || undefined} aria-required={required || undefined}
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
        error={selectionMessage?.text ?? null}
        createLabel={canCreateCatalog ? 'Crear documento' : undefined}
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
            commitOnSelect(created.name, 'Documento creado y agregado.')
          }}
        />,
        document.body,
      )}
    {dialog && createPortal(dialog, document.body)}
    <div id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true" className="ex-review-status">
      {notice?.message && <p className="ex-review-note">{notice.message}</p>}
    </div>
  </Stack>
}
