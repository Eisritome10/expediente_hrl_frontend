import { useId, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Combobox, type ComboboxOption } from '@/components/shared/Combobox'
import { useAuth } from '@/hooks/useAuth'
import { useAvailableRequestableDocuments } from '@/hooks/useRequestableDocuments'
import { RequestableDocumentFormDialog } from '@/pages/requestable-documents/RequestableDocumentFormDialog'
import {
  buildDocumentTypeOptions,
  normalizeDocumentType,
  resolveDocumentTypeValue,
} from './document-type-field'

export interface DocumentTypeFieldProps {
  id?: string
  label?: string
  value: string | null
  onChange: (value: string | null) => void
  disabled?: boolean
  options?: readonly string[]
  hint?: string
  required?: boolean
}

/**
 * Selector buscable del tipo de documento de un adjunto, alimentado por el
 * catálogo CRUD `RequestableDocument` con alta rápida para ADMIN/SUPERADMIN.
 */
export function DocumentTypeField({
  id,
  label = 'Tipo de documento',
  value,
  onChange,
  disabled = false,
  options,
  hint,
  required = false,
}: DocumentTypeFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? `${generatedId}-document-type`
  const labelId = `${fieldId}-label`
  const hintId = `${fieldId}-hint`
  const { user } = useAuth()
  const userRoles = user?.roles ?? (user?.role ? [user.role] : [])
  const canCreate = options === undefined && (userRoles.includes('SUPERADMIN') || userRoles.includes('ADMIN'))
  const [createOpen, setCreateOpen] = useState(false)

  const catalog = useAvailableRequestableDocuments(options === undefined)
  const catalogNames = useMemo(
    () => options ?? (catalog.data ?? []).map((document) => document.name),
    [options, catalog.data],
  )
  const comboboxOptions = useMemo<ComboboxOption[]>(
    () => buildDocumentTypeOptions(catalogNames, value).map((name) => ({ id: name, label: name })),
    [catalogNames, value],
  )
  const selectedValue = resolveDocumentTypeValue(value)

  return (
    <div className="ex-document-type-field">
      <label id={labelId} htmlFor={fieldId} className="ex-document-type-field__label">{label}
        {required && <span className="ex-document-type-field__required">Obligatorio</span>}
      </label>
      <Combobox
        id={fieldId}
        aria-labelledby={labelId}
        aria-describedby={hint ? hintId : undefined}
        label="Tipo de documento"
        placeholder={required ? 'Elige un tipo de documento' : 'Sin especificar (opcional)'}
        emptyMessage="No se encontraron tipos de documento."
        options={comboboxOptions}
        value={selectedValue}
        loading={options === undefined && catalog.isPending}
        disabled={disabled}
        createLabel="Nuevo tipo de documento"
        onCreateNew={canCreate ? () => setCreateOpen(true) : undefined}
        onChange={(next) => onChange(normalizeDocumentType(next))}
      />
      {hint && <p id={hintId} className="ex-document-type-field__hint">{hint}</p>}

      {canCreate && createOpen && createPortal(
        <RequestableDocumentFormDialog
          open={createOpen}
          variant="dialog"
          requestableDocument={null}
          onClose={() => setCreateOpen(false)}
          onCreated={(created) => {
            const normalized = normalizeDocumentType(created.name)
            if (normalized) onChange(normalized)
          }}
        />,
        document.body,
      )}
    </div>
  )
}
