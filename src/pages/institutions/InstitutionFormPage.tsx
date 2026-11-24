import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Card, Skeleton, Stack } from '@hrl/core-ui'
import { useInstitution } from '@/hooks/useInstitutions'
import { InstitutionFormFields } from '@/pages/institutions/InstitutionFormDialog'

export function InstitutionFormPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const institution = useInstitution(id ?? null)
  const back = () => navigate('/instituciones')

  return <Stack gap={4} className="ex-institution-form-page">
    <Stack align="start"><Button tone="ghost" onClick={back}>Volver a instituciones</Button></Stack>
    {id && institution.isPending ? <Skeleton height="var(--space-6)" /> :
      id && (institution.isError || !institution.data) ? <Alert tone="error">No se pudo cargar la institución.</Alert> :
      <Card title={id ? 'Datos de la institución' : 'Datos de la nueva institución'}>
        <InstitutionFormFields key={id ?? 'new'} institution={institution.data ?? null} onClose={back} />
      </Card>}
  </Stack>
}
