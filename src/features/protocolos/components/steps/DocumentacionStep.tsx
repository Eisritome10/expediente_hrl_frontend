import { Stack } from '@hrl/core-ui'
import type { JSX } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { FormInput } from '@/components/shared/form'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'
import { DocumentosAdjuntadosStep } from './DocumentosAdjuntadosStep'

export function DocumentacionStep({ showAttachments = true }: { showAttachments?: boolean } = {}): JSX.Element {
  const { control } = useFormContext<ProtocolCorrectionFormValues>()
  const hasEthicsCertificate = useWatch({ control, name: 'hasEthicsCertificate' })

  return (
    <Stack gap={4} data-slot="documentation-step" className="ex-wizard-catalog">
      {hasEthicsCertificate && (
        <Stack as="section" gap={4} data-slot="ethics-certificate" className="ex-wizard-step">
          <h3 data-slot="ethics-certificate-heading" className="ex-wizard-heading ex-wizard-certificate-heading">Constancia ética (dato histórico)</h3>
          <div data-slot="ethics-certificate-fields" className="ex-wizard-common-fields ex-wizard-certificate-fields">
            <div data-slot="ethics-certificate-code" className="ex-wizard-certificate-code">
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
        </Stack>
      )}
      {showAttachments && <DocumentosAdjuntadosStep />}
    </Stack>
  )
}
