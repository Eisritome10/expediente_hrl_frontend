import type { JSX } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { FormField, Input } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import type { ProtocolCorrectionFormValues } from '@/schemas/protocol-correction.schema'

export function DocumentacionStep(): JSX.Element {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<ProtocolCorrectionFormValues>()
  const [informedConsent, hasEthicsCertificate] = useWatch({
    control,
    name: ['informedConsent', 'hasEthicsCertificate'],
  })

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">Documentación y autorizaciones del protocolo de investigación.</p>

      <Switch
        checked={informedConsent}
        onChange={(checked) => setValue('informedConsent', checked, { shouldValidate: true })}
        label="Cuenta con consentimiento informado"
        description="Indica si el protocolo cuenta con el consentimiento informado."
      />

      <FormField
        label="Departamento al que se dirige el permiso"
        htmlFor="departmentDirectedPermission"
        error={errors.departmentDirectedPermission?.message}
      >
        <Input
          id="departmentDirectedPermission"
          className="uppercase"
          maxLength={200}
          error={errors.departmentDirectedPermission?.message}
          {...register('departmentDirectedPermission')}
        />
      </FormField>

      {hasEthicsCertificate && (
        <section aria-labelledby="constancia-etica-title" className="flex flex-col gap-4 border-t border-border pt-6">
          <h3 id="constancia-etica-title" className="text-base font-semibold text-text">
            Constancia ética (dato histórico)
          </h3>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="N° o código de constancia ética"
              htmlFor="ethicsCertificateId"
              error={errors.ethicsCertificateId?.message}
            >
              <Input
                id="ethicsCertificateId"
                className="uppercase"
                maxLength={100}
                error={errors.ethicsCertificateId?.message}
                {...register('ethicsCertificateId')}
              />
            </FormField>

            <FormField
              label="Fecha de constancia ética"
              htmlFor="ethicsCertificateDate"
              error={errors.ethicsCertificateDate?.message}
            >
              <Input
                id="ethicsCertificateDate"
                type="date"
                error={errors.ethicsCertificateDate?.message}
                {...register('ethicsCertificateDate')}
              />
            </FormField>
          </div>
        </section>
      )}
    </div>
  )
}
