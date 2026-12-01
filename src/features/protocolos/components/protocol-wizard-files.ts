import { normalizeDocumentName } from './protocol-file-rules.ts'

export const WIZARD_FILE_UNNAMED_MESSAGE = 'Escribe el nombre del documento o quita su archivo antes de registrar.'

export type WizardFiles = { protocol: File | null; attachments: (File | null)[] }
type DocumentRow = { value: string }

export function alignWizardFiles(files: WizardFiles, count: number): WizardFiles {
  return { ...files, attachments: Array.from({ length: count }, (_, index) => files.attachments[index] ?? null) }
}

export function setWizardAttachment(files: WizardFiles, index: number, file: File | null): WizardFiles {
  const next = alignWizardFiles(files, Math.max(files.attachments.length, index + 1))
  next.attachments[index] = file
  return next
}

export function removeWizardAttachment(files: WizardFiles, index: number): WizardFiles {
  return { ...files, attachments: files.attachments.filter((_, position) => position !== index) }
}

// Los cambios de nombre conservan el archivo por índice; las eliminaciones
// programáticas de filas conservadas en orden desplazan también sus archivos.
export function reconcileWizardFiles(files: WizardFiles, previous: readonly DocumentRow[], next: readonly DocumentRow[]): WizardFiles {
  if (next.length > previous.length) {
    let cursor = 0
    const indices = previous.map(({ value }) => {
      const index = next.findIndex((row, position) => position >= cursor && row.value === value)
      cursor = index < 0 ? next.length : index + 1
      return index
    })
    if (indices.every((index) => index >= 0)) {
      const result = alignWizardFiles({ ...files, attachments: [] }, next.length)
      indices.forEach((index, previousIndex) => { result.attachments[index] = files.attachments[previousIndex] ?? null })
      return result
    }
  }
  if (next.length < previous.length) {
    let cursor = 0
    const indices = next.map(({ value }) => {
      const index = previous.findIndex((row, position) => position >= cursor && row.value === value)
      cursor = index < 0 ? previous.length : index + 1
      return index
    })
    if (indices.every((index) => index >= 0)) {
      return { ...files, attachments: indices.map((index) => files.attachments[index] ?? null) }
    }
  }
  return alignWizardFiles(files, next.length)
}

export function unnamedWizardFiles(files: WizardFiles, documents: readonly DocumentRow[]): number[] {
  return files.attachments.flatMap((file, index) => file && !documents[index]?.value.trim() ? [index] : [])
}

export function incompleteWizardRows(files: WizardFiles, documents: readonly DocumentRow[]): number[] {
  return Array.from({ length: Math.max(files.attachments.length, documents.length) }, (_, index) => index)
    .filter((index) => !documents[index]?.value.trim() || !files.attachments[index])
}

export type WizardUpload = { kind: 'protocol'; file: File } | { kind: 'attachment'; file: File; documentName: string }

export function planWizardUploads(files: WizardFiles, documents: readonly DocumentRow[]): WizardUpload[] {
  if (unnamedWizardFiles(files, documents).length) throw new Error(WIZARD_FILE_UNNAMED_MESSAGE)
  const plan: WizardUpload[] = files.protocol ? [{ kind: 'protocol', file: files.protocol }] : []
  documents.forEach(({ value }, index) => {
    const file = files.attachments[index]
    const documentName = normalizeDocumentName(value)
    if (file && documentName) plan.push({ kind: 'attachment', file, documentName })
  })
  return plan
}

export async function executeWizardUploads(id: string, plan: readonly WizardUpload[], upload: {
  protocol: (id: string, file: File) => Promise<unknown>
  attachment: (id: string, documentName: string, file: File) => Promise<unknown>
}) {
  const failures: { item: WizardUpload; error: unknown }[] = []
  for (const item of plan) {
    try {
      if (item.kind === 'protocol') await upload.protocol(id, item.file)
      else await upload.attachment(id, item.documentName, item.file)
    } catch (error) {
      failures.push({ item, error })
    }
  }
  return failures
}
