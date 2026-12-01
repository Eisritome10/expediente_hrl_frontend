import type { JSX } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { FormInput } from '@/components/shared/form'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'
import { DocumentosAdjuntadosStep } from './DocumentosAdjuntadosStep'

export function DocumentacionStep(): JSX.Element {
  const { control } = useFormContext<ProtocolCorrectionFormValues>()
  const hasEthicsCertificate = useWatch({ control, name: 'hasEthicsCertificate' })

  return (
    <div data-slot="documentation-step" className="@container min-w-0 space-y-4">
      {hasEthicsCertificate && (
        <section data-slot="ethics-certificate" className="space-y-4">
          <h3 data-slot="ethics-certificate-heading" className="text-sm font-semibold">Constancia ética (dato histórico)</h3>
          <div data-slot="ethics-certificate-fields" className="grid gap-4 @xl:grid-cols-12 [&>*]:min-w-0 @xl:[&>*]:col-span-6 @xl:[&>*:only-child]:col-span-12 [&_input]:font-mono [&_input]:tabular-nums [&_button]:font-mono [&_button]:tabular-nums">
            <div data-slot="ethics-certificate-code" className="min-w-0 [&_input]:uppercase">
              <FormInput name="ethicsCertificateId" control={control}
                label="N° o código de constancia ética"
                id="ethicsCertificateId"
                maxLength={100}
              />
            </div>

            <FormInput name="ethicsCertificateDate" control={control}
              label="Fecha de constancia ética"
              id="ethicsCertificateDate"
              type="date"
            />
          </div>
        </section>
      )}
      <DocumentosAdjuntadosStep />
    </div>
  )
}
