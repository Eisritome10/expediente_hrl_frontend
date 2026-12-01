import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useFormContext } from 'react-hook-form'
import { FormCombobox } from '@/components/shared/form'
import type { ComboboxOption } from '@/components/shared/Combobox'
import { useAuth } from '@/hooks/useAuth'
import { useResearchLinesByType } from '@/hooks/useResearchLines'
import { ResearchLineFormDialog } from '@/pages/research-lines/ResearchLineFormDialog'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

export function LineasInvestigacionFields() {
  const { user } = useAuth()
  const [openResearchLineDialog, setOpenResearchLineDialog] = useState<'HRL' | 'META_2030' | null>(null)
  const { control } = useFormContext<ProtocolFormValues>()

  const lineasHrl = useResearchLinesByType('HRL')
  const lineasMeta2030 = useResearchLinesByType('META_2030')

  const hrlOptions: ComboboxOption[] = (lineasHrl.data?.data ?? []).map((line) => ({ id: line.id, label: line.name }))
  const meta2030Options: ComboboxOption[] = (lineasMeta2030.data?.data ?? []).map((line) => ({
    id: line.id,
    label: line.name,
  }))

  return (
    <>
      <div data-slot="research-line-fields" className="grid gap-4 @xl:grid-cols-12 [&>*]:min-w-0 @xl:[&>*]:col-span-6">
        <FormCombobox name="hrlResearchLineId" control={control} label="Línea de investigación HRL"
          id="hrlResearchLineId" required options={hrlOptions} loading={lineasHrl.isPending}
          placeholder="Selecciona la línea HRL" onCreateNew={user?.role === 'SUPERADMIN' ? () => setOpenResearchLineDialog('HRL') : undefined} />

        <FormCombobox name="meta2030ResearchLineId" control={control} label="Línea de investigación Meta 2030"
          id="meta2030ResearchLineId" required options={meta2030Options} loading={lineasMeta2030.isPending}
          placeholder="Selecciona la línea Meta 2030" onCreateNew={user?.role === 'SUPERADMIN' ? () => setOpenResearchLineDialog('META_2030') : undefined} />
      </div>

      {openResearchLineDialog && createPortal(
        <ResearchLineFormDialog open onClose={() => setOpenResearchLineDialog(null)}
          researchLine={null} type={openResearchLineDialog} />,
        document.body,
      )}
    </>
  )
}
