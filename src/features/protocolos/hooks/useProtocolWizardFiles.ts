import { useEffect, useRef, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { ATTACHED_DOCUMENTS_MAX, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import { documentNameFromFile, validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import {
  alignWizardFiles, reconcileWizardFiles, removeWizardAttachment, setWizardAttachment,
  type WizardFiles,
} from '@/features/protocolos/components/protocol-wizard-files'

export function useProtocolWizardFiles(methods: UseFormReturn<ProtocolFormValues>, uploading: boolean) {
  const [files, setFiles] = useState<WizardFiles>(() => alignWizardFiles({ protocol: null, attachments: [] }, methods.getValues('attachedDocuments').length))
  const current = useRef(files)
  const previous = useRef(methods.getValues('attachedDocuments').map((row) => ({ ...row })))
  const update = (next: WizardFiles) => {
    current.current = next
    setFiles(next)
  }
  useEffect(() => methods.subscribe({ name: 'attachedDocuments', formState: { values: true }, callback: ({ values }) => {
    const documents = values.attachedDocuments ?? []
    const next = reconcileWizardFiles(current.current, previous.current, documents)
    previous.current = documents.map((row) => ({ ...row }))
    if (next.attachments.length !== current.current.attachments.length
      || next.attachments.some((file, index) => file !== current.current.attachments[index])) {
      current.current = next
      setFiles(next)
    }
  } }), [methods])
  const hasFiles = Boolean(files.protocol || files.attachments.some(Boolean))
  useEffect(() => {
    if (!hasFiles && !uploading) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [hasFiles, uploading])

  return {
    files, hasFiles,
    setProtocol: (file: File | null) => update({ ...current.current, protocol: file }),
    setAttachment: (index: number, file: File | null) => update(setWizardAttachment(current.current, index, file)),
    addAttachment: (file: File, append: (row: { value: string }) => void) => {
      const documents = methods.getValues('attachedDocuments')
      if (documents.length >= ATTACHED_DOCUMENTS_MAX || validateProtocolFile(file, 'attachment')) return
      const row = { value: documentNameFromFile(file.name, documents.map(({ value }) => value)) }
      previous.current = [...documents, row]
      update(setWizardAttachment(current.current, documents.length, file))
      append(row)
    },
    removeProtocolAndAttachments: (remove: () => void) => {
      previous.current = []
      update({ protocol: null, attachments: [] })
      remove()
    },
    removeDocument: (index: number, remove: () => void) => {
      previous.current = previous.current.filter((_, position) => position !== index)
      update(removeWizardAttachment(current.current, index))
      remove()
    },
  }
}
