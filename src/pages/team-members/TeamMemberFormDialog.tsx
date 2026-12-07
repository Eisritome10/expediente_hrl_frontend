import { useEffect, useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Grid, Stack } from '@hrl/core-ui'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormInput } from '@/components/shared/form/FormInput'
import { FormSelect } from '@/components/shared/form/FormSelect'
import { FormSwitch } from '@/components/shared/form/FormSwitch'
import { FormTextarea } from '@/components/shared/form/FormTextarea'
import { getTeamMemberPhotoBlob } from '@/api/team-members'
import { useCreateTeamMember, useUpdateTeamMember } from '@/hooks/useTeamMembers'
import { getTeamMemberErrorMessage } from '@/pages/team-members/team-member-error-messages'
import { TEAM_MEMBER_PROFILE_LABELS, TEAM_MEMBER_PROFILES, teamMemberFormSchema, type TeamMemberFormValues } from '@/schemas/team-member.schema'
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
  const photoInputRef = useRef<HTMLInputElement>(null)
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
      {/* Stack reenvía noValidate al formulario; el .d.ts del kit solo declara atributos de HTMLElement. */}
      <Stack as="form" gap={4} data-slot="team-member-form" className="ex-admin__form ex-admin__touch" onSubmit={handleSubmit(onSubmit)} {...{ noValidate: true }}>
        <Grid columns={1} gap={4} className="ex-admin__team-grid">
          <Stack gap={2}>
            <div className="ex-admin__team-preview">
              {preview ? (
                <img src={preview} alt={member?.name ? `Foto de ${member.name}` : 'Vista previa de la foto'} className="ex-admin__team-preview-image" />
              ) : (
                <span className="ex-admin__team-no-photo">Sin foto</span>
              )}
            </div>
            <Stack gap={2} className="ex-form-field">
              <label htmlFor="team-member-photo" className="ex-form-label ex-admin__small">Foto</label>
              {/* hrl-nativo: el kit no admite archivos; el botón abre el input conservando sus atributos accesibles. */}
              <input
                ref={photoInputRef}
                tabIndex={-1}
                id="team-member-photo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="ex-admin__team-photo-input"
                onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)}
                aria-describedby={errors.photo?.message ? 'team-member-photo-error' : 'team-member-photo-hint'}
                aria-invalid={errors.photo?.message ? true : undefined}
              />
              <Button data-slot="button" type="button" tone="ghost" onClick={() => photoInputRef.current?.click()}
                aria-describedby={errors.photo?.message ? 'team-member-photo-error' : 'team-member-photo-hint'}
                aria-invalid={errors.photo?.message ? true : undefined}>Foto</Button>
              {errors.photo?.message && <p id="team-member-photo-error" role="alert" className="ex-form-error ex-admin__team-message">{String(errors.photo.message)}</p>}
              <p id="team-member-photo-hint" className="ex-form-hint ex-admin__team-message">JPG, PNG o WebP. Máx. 5 MB.</p>
            </Stack>
          </Stack>

          <Grid columns={1} gap={4}>
            <FormInput name="name" label="Nombre" required autoFocus placeholder="Dra. Ana Pérez" maxLength={120} />
            <FormInput name="position" label="Cargo" required placeholder="Coordinadora de investigación" maxLength={120} />
            <FormSelect name="profile" label="Perfil" required options={TEAM_MEMBER_PROFILES.map((value) => ({ value, label: TEAM_MEMBER_PROFILE_LABELS[value] }))} />
          </Grid>
        </Grid>

        <FormTextarea name="detail" label="Perfil / detalle" placeholder="Breve descripción (opcional)" rows={4} maxLength={1000} />
        <FormSwitch name="isVisible" label="Mostrar en la página pública" description={isEditing ? 'Controla si esta persona aparece en la web pública.' : 'Las personas nuevas quedan ocultas por defecto.'} />

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} data-slot="catalog-form-actions" className="ex-admin__form-actions">
          <Button data-slot="button" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
          <Button data-slot="button" type="submit" loading={isSubmitting} loadingText="Guardar">Guardar</Button>
        </Stack>
      </Stack>
    </FormProvider>
  )
}
