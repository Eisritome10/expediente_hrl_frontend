import { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { FormCombobox } from '@/components/shared/form'
import type { ComboboxOption } from '@/components/shared/Combobox'
import { useAuth } from '@/hooks/useAuth'
import { useResearchLinesByType } from '@/hooks/useResearchLines'
import { ResearchLineFormDialog } from '@/pages/research-lines/ResearchLineFormDialog'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import { mergeCreatedOptions } from '@/features/protocolos/components/wizard-quick-create'

export function LineasInvestigacionFields() {
  const { user } = useAuth()
  const [openResearchLineDialog, setOpenResearchLineDialog] = useState<'HRL' | 'META_2030' | null>(null)
  const [createdHrlLines, setCreatedHrlLines] = useState<ComboboxOption[]>([])
  const [createdMetaLines, setCreatedMetaLines] = useState<ComboboxOption[]>([])
  const { control, setValue } = useFormContext<ProtocolFormValues>()

  const lineasHrl = useResearchLinesByType('HRL')
  const lineasMeta2030 = useResearchLinesByType('META_2030')

  const hrlOptions: ComboboxOption[] = mergeCreatedOptions(
    (lineasHrl.data?.data ?? []).map((line) => ({ id: line.id, label: line.name })),
    createdHrlLines,
  )
  const meta2030Options: ComboboxOption[] = mergeCreatedOptions(
    (lineasMeta2030.data?.data ?? []).map((line) => ({ id: line.id, label: line.name })),
    createdMetaLines,
  )

  return (
    <>
      <div data-slot="research-line-fields" className="ex-wizard-research-line-fields">
        <FormCombobox name="hrlResearchLineId" control={control} label="Línea de investigación HRL"
          id="hrlResearchLineId" required options={hrlOptions} loading={lineasHrl.isPending}
          placeholder="Selecciona la línea HRL" onCreateNew={user?.role === 'SUPERADMIN' ? () => setOpenResearchLineDialog('HRL') : undefined} />

        <FormCombobox name="meta2030ResearchLineId" control={control} label="Línea de investigación Meta 2030"
          id="meta2030ResearchLineId" required options={meta2030Options} loading={lineasMeta2030.isPending}
          placeholder="Selecciona la línea Meta 2030" onCreateNew={user?.role === 'SUPERADMIN' ? () => setOpenResearchLineDialog('META_2030') : undefined} />
      </div>

      {openResearchLineDialog && (
        <ResearchLineFormDialog
          open
          variant="dialog"
          onClose={() => setOpenResearchLineDialog(null)}
          researchLine={null}
          type={openResearchLineDialog}
          onCreated={(created) => {
            const option = { id: created.id, label: created.name }
            if (created.type === 'HRL') {
              setCreatedHrlLines((prev) => mergeCreatedOptions(prev, [option]))
              setValue('hrlResearchLineId', created.id, { shouldValidate: true, shouldDirty: true })
            } else {
              setCreatedMetaLines((prev) => mergeCreatedOptions(prev, [option]))
              setValue('meta2030ResearchLineId', created.id, { shouldValidate: true, shouldDirty: true })
            }
          }}
        />
      )}
    </>
  )
}
