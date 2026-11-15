import type { JSX } from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Card, Grid, Stack, Switch } from '@hrl/core-ui'
import { FormInput } from '@/components/shared/form'
import { FormKitControl } from '@/components/shared/form/FormInput'
import type { ProtocolCorrectionFormValues } from '@/schemas/protocol-correction.schema'

export function DocumentacionStep(): JSX.Element {
  const {
    control,
    setValue,
  } = useFormContext<ProtocolCorrectionFormValues>()
  const [informedConsent, hasEthicsCertificate] = useWatch({
    control,
    name: ['informedConsent', 'hasEthicsCertificate'],
  })

  return (
    <Stack gap={5}>
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">Documentación y autorizaciones del protocolo de investigación.</p>

      <Controller name="informedConsent" control={control} render={({ field }) => (
        <FormKitControl controlRef={field.ref} onBlur={field.onBlur}>
          <Switch
            checked={informedConsent}
            onChange={(checked) => setValue('informedConsent', checked, { shouldValidate: true })}
            label="Cuenta con consentimiento informado"
            description="Indica si el protocolo cuenta con el consentimiento informado."
          />
        </FormKitControl>
      )} />

      <Stack className="ex-protocol-documentation-uppercase">
        <FormInput name="departmentDirectedPermission" control={control}
          label="Departamento al que se dirige el permiso"
          id="departmentDirectedPermission"
          maxLength={200}
        />
      </Stack>

      {hasEthicsCertificate && (
        <Card title="Constancia ética (dato histórico)" headingLevel={3}>
          <Grid gap={5}>
            <Stack className="ex-protocol-documentation-uppercase">
              <FormInput name="ethicsCertificateId" control={control}
                label="N° o código de constancia ética"
                id="ethicsCertificateId"
                maxLength={100}
              />
            </Stack>

            <FormInput name="ethicsCertificateDate" control={control}
              label="Fecha de constancia ética"
              id="ethicsCertificateDate"
              type="date"
            />
          </Grid>
        </Card>
      )}
    </Stack>
  )
}
