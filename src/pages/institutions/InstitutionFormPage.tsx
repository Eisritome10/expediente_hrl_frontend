import { useNavigate, useParams } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { FormDialog } from '@/components/shared/FormDialog'
import { useInstitution } from '@/hooks/useInstitutions'
import { InstitutionFormDialog } from '@/pages/institutions/InstitutionFormDialog'
import { InstitutionsListPage } from '@/pages/institutions/InstitutionsListPage'

export function InstitutionFormPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const institution = useInstitution(id ?? null)
  const back = () => navigate('/instituciones')

  return (
    <>
      <InstitutionsListPage routedFormOpen />
      {id && institution.isPending ? (
        <FormDialog variant="sheet" onClose={back} title="Editar institución">
          <Skeleton className="h-8" />
        </FormDialog>
      ) : id && (institution.isError || !institution.data) ? (
        <FormDialog variant="sheet" onClose={back} title="Editar institución">
          <Alert variant="destructive"><AlertDescription>No se pudo cargar la institución.</AlertDescription></Alert>
        </FormDialog>
      ) : (
        <InstitutionFormDialog key={id ?? 'new'} open institution={institution.data ?? null} onClose={back} />
      )}
    </>
  )
}
