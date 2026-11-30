import { useId, type JSX } from 'react'
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { FormInput } from '@/components/shared/form'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'

export function DocumentacionStep(): JSX.Element {
  const switchId = useId()
  const {
    control,
    setValue,
  } = useFormContext<ProtocolCorrectionFormValues>()
  const [informedConsent, hasEthicsCertificate] = useWatch({
    control,
    name: ['informedConsent', 'hasEthicsCertificate'],
  })

  return (
    <div data-slot="documentation-step" className="@container min-w-0 space-y-4">
      <Controller name="informedConsent" control={control} render={({ field }) => (
        <Field className="gap-1.5">
          <div data-slot="form-toggle-control" className="flex min-h-8 items-center gap-2">
            <Switch ref={field.ref} id={`${switchId}-informedConsent`} name={field.name}
              onBlur={field.onBlur} checked={informedConsent} onCheckedChange={(checked) => setValue('informedConsent', checked, { shouldValidate: true })}
              aria-describedby={`${switchId}-informedConsent-description`} />
            <FieldLabel htmlFor={`${switchId}-informedConsent`} className="text-xs font-medium">Cuenta con consentimiento informado</FieldLabel>
          </div>
          <FieldDescription id={`${switchId}-informedConsent-description`} className="text-xs text-muted-foreground">
            Indica si el protocolo cuenta con el consentimiento informado.
          </FieldDescription>
        </Field>
      )} />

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
    </div>
  )
}
