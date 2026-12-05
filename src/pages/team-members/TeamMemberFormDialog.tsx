import { useEffect, useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormSelect } from '@/components/shared/form/FormSelect'
import { FormSwitch } from '@/components/shared/form/FormSwitch'
import { FormTextarea } from '@/components/shared/form/FormTextarea'
import { getTeamMemberPhotoBlob } from '@/api/team-members'
import { useCreateTeamMember, useUpdateTeamMember } from '@/hooks/useTeamMembers'
import { getTeamMemberErrorMessage } from '@/pages/team-members/team-member-error-messages'
import { TEAM_MEMBER_PROFILE_LABELS, teamMemberFormSchema, type TeamMemberFormValues } from '@/schemas/team-member.schema'
import type { TeamMember } from '@/types/entities'

export function TeamMemberFormDialog({
  open,
  onClose,
  member,
}: {
  open: boolean
  onClose: () => void
  member: TeamMember | null
}) {
  if (!open) return null

  return (
    <FormDialog variant="sheet" onClose={onClose} title={member ? 'Editar integrante' : 'Nuevo integrante'}>
      <TeamMemberFormFields key={member?.id ?? 'new'} member={member} onClose={onClose} />
    </FormDialog>
  )
}

function TeamMemberFormFields({ member, onClose }: { member: TeamMember | null; onClose: () => void }) {
  const isEditing = Boolean(member)
  const [formError, setFormError] = useState<string | null>(null)
  const [serverPreview, setServerPreview] = useState<string | null>(null)
  const [localPreview, setLocalPreview] = useState<string | null>(null)
  const localUrlRef = useRef<string | null>(null)
  const createMember = useCreateTeamMember()
  const updateMember = useUpdateTeamMember()

  const methods = useForm<TeamMemberFormValues>({
    mode: 'onTouched',
    reValidateMode: 'onChange',
    resolver: zodResolver(teamMemberFormSchema),
    defaultValues: {
      name: member?.name ?? '',
      position: member?.position ?? '',
      profile: member?.profile ?? 'OADI',
      detail: member?.detail ?? '',
      isVisible: member?.isVisible ?? false,
      photo: null,
    },
  })

  const { handleSubmit, setValue, formState: { errors, isSubmitting } } = methods

  useEffect(() => {
    if (!member?.photoUrl) return
    let cancelled = false
    let url: string | null = null
    void getTeamMemberPhotoBlob(member.id)
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setServerPreview(url)
      })
      .catch(() => {
        // Sin foto o sin acceso: se muestra placeholder.
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [member?.id, member?.photoUrl, member?.updatedAt])

  useEffect(() => () => {
    if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current)
  }, [])

  const preview = localPreview ?? serverPreview

  const onPhotoChange = (file: File | null) => {
    setValue('photo', file, { shouldDirty: true, shouldTouch: true, shouldValidate: true })
    if (localUrlRef.current) {
      URL.revokeObjectURL(localUrlRef.current)
      localUrlRef.current = null
    }
    if (file) {
      const url = URL.createObjectURL(file)
      localUrlRef.current = url
      setLocalPreview(url)
    } else {
      setLocalPreview(null)
    }
  }

  const onSubmit = async (values: TeamMemberFormValues) => {
    setFormError(null)
    try {
      const payload = {
        name: values.name.trim(),
        position: values.position.trim(),
        profile: values.profile,
        detail: values.detail?.trim() ? values.detail.trim() : null,
        isVisible: values.isVisible,
        photo: values.photo ?? undefined,
      }
      if (isEditing && member) {
        await updateMember.mutateAsync({ id: member.id, payload })
      } else {
        await createMember.mutateAsync(payload)
      }
      onClose()
    } catch (error) {
      setFormError(getTeamMemberErrorMessage(error))
    }
  }

  return (
    <FormProvider {...methods}>
      <form data-slot="team-member-form" className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:items-start">
          <div className="flex flex-col gap-2">
            <div className="flex aspect-[4/5] w-full max-w-[120px] items-center justify-center overflow-hidden bg-muted text-[11px] text-muted-foreground">
              {preview ? (
                <img src={preview} alt={member?.name ? `Foto de ${member.name}` : 'Vista previa de la foto'} className="h-full w-full object-cover" />
              ) : (
                <span className="px-2 text-center">Sin foto</span>
              )}
            </div>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="team-member-photo" className="text-xs font-medium">Foto</FieldLabel>
              <Input
                id="team-member-photo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="h-8 px-2 py-1 text-xs"
                onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)}
                aria-describedby={errors.photo?.message ? 'team-member-photo-error' : 'team-member-photo-hint'}
                aria-invalid={errors.photo?.message ? true : undefined}
              />
              {errors.photo?.message && <FieldError id="team-member-photo-error" className="text-xs">{String(errors.photo.message)}</FieldError>}
              <FieldDescription id="team-member-photo-hint" className="text-xs text-muted-foreground">JPG, PNG o WebP. Máx. 5 MB.</FieldDescription>
            </Field>
          </div>

          <div className="grid gap-4">
            <FormInput name="name" label="Nombre" required autoFocus placeholder="Dra. Ana Pérez" maxLength={120} />
            <FormInput name="position" label="Cargo" required placeholder="Coordinadora de investigación" maxLength={120} />
            <FormSelect name="profile" label="Perfil" required options={[
              { value: 'OADI', label: TEAM_MEMBER_PROFILE_LABELS.OADI },
              { value: 'DEVELOPER', label: TEAM_MEMBER_PROFILE_LABELS.DEVELOPER },
            ]} />
          </div>
        </div>

        <FormTextarea name="detail" label="Perfil / detalle" placeholder="Breve descripción (opcional)" rows={4} maxLength={1000} />
        <FormSwitch name="isVisible" label="Mostrar en la página pública" description={isEditing ? 'Controla si esta persona aparece en la web pública.' : 'Las personas nuevas quedan ocultas por defecto.'} />

        {formError && <FormAlert>{formError}</FormAlert>}

        <div data-slot="catalog-form-actions" className="mt-1 flex flex-wrap justify-end gap-2 pt-4">
          <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>Guardar</Button>
        </div>
      </form>
    </FormProvider>
  )
}
