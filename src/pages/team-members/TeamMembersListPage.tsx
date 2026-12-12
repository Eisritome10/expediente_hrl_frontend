import { useMemo, useRef, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, Badge, Button, Stack, cx } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { EmptyState } from '@/components/shared/EmptyState'
import { EntityCard, EntityCardSkeleton } from '@/components/shared/list/EntityCard'
import { ListHeading } from '@/components/shared/list/ListHeading'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { useDeleteTeamMember, usePatchTeamMember, useTeamMembersList } from '@/hooks/useTeamMembers'
import { useTeamMemberPhoto } from '@/hooks/useTeamMemberPhoto'
import { TeamMemberFormDialog } from '@/pages/team-members/TeamMemberFormDialog'
import { TEAM_MEMBER_PROFILE_LABELS } from '@/schemas/team-member.schema'
import type { TeamMember } from '@/types/entities'

function byOrder(a: TeamMember, b: TeamMember) {
  return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'es')
}

export function TeamMembersListPage() {
  const isDesktop = useIsDesktop()
  const query = useTeamMembersList()
  const deleteMember = useDeleteTeamMember()
  const patchMember = usePatchTeamMember()
  const [formOpen, setFormOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null)
  const [deletingMember, setDeletingMember] = useState<TeamMember | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const busyRef = useRef(false)

  const members = useMemo(() => [...(query.data ?? [])].sort(byOrder), [query.data])

  const openCreateDialog = () => {
    setEditingMember(null)
    setFormOpen(true)
  }

  const openEditDialog = (member: TeamMember) => {
    setEditingMember(member)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingMember) return
    await deleteMember.mutateAsync(deletingMember.id)
    setDeletingMember(null)
  }

  const toggleVisibility = async (member: TeamMember, next: boolean) => {
    if (busyRef.current) return
    busyRef.current = true
    setBusyId(member.id)
    try {
      await patchMember.mutateAsync({ id: member.id, payload: { isVisible: next } })
    } finally {
      busyRef.current = false
      setBusyId(null)
    }
  }

  const move = async (member: TeamMember, direction: -1 | 1) => {
    if (busyRef.current) return
    const index = members.findIndex((m) => m.id === member.id)
    const target = members[index + direction]
    if (!target) return
    busyRef.current = true
    setBusyId(member.id)
    try {
      const currentOrder = index
      const targetOrder = index + direction
      await patchMember.mutateAsync({ id: member.id, payload: { sortOrder: targetOrder } })
      await patchMember.mutateAsync({ id: target.id, payload: { sortOrder: currentOrder } })
      const normalized = members
        .map((m, i) => ({ member: m, index: i }))
        .filter(({ member: m }) => m.id !== member.id && m.id !== target.id)
      for (const { member: m, index: i } of normalized) {
        if (m.sortOrder !== i) await patchMember.mutateAsync({ id: m.id, payload: { sortOrder: i } })
      }
    } finally {
      busyRef.current = false
      setBusyId(null)
    }
  }

  const columns: ColumnDef<TeamMember>[] = [
    {
      id: 'photo',
      meta: { label: 'Foto' },
      cell: ({ row: { original } }) => <MemberPhoto member={original} size="sm" />,
    },
    { accessorKey: 'name', meta: { label: 'Nombre' } },
    { accessorKey: 'position', meta: { label: 'Cargo' } },
    {
      accessorKey: 'profile',
      meta: { label: 'Perfil' },
      cell: ({ row: { original } }) => <Badge tone="none" label={TEAM_MEMBER_PROFILE_LABELS[original.profile]} />,
    },
    {
      id: 'isVisible',
      meta: { label: 'Visible' },
      cell: ({ row: { original } }) => (
        <Stack direction="row" align="center" gap={2} onClick={(e) => e.stopPropagation()}>
          <Button data-slot="switch" type="button" tone="ghost" role="switch"
            aria-checked={original.isVisible}
            disabled={busyId === original.id || patchMember.isPending}
            onClick={() => void toggleVisibility(original, !original.isVisible)}
            aria-label={original.isVisible ? `Ocultar a ${original.name}` : `Mostrar a ${original.name}`}
          >{original.isVisible ? 'Sí' : 'No'}</Button>
        </Stack>
      ),
    },
    {
      id: 'actions',
      meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original, index } }) => (
        <DataTableRowActions label={`Acciones de ${original.name}`} actions={[
          { label: 'Subir', icon: 'sh-arrow-right', onSelect: () => void move(original, -1), disabled: index === 0 || busyId !== null },
          { label: 'Bajar', icon: 'sh-arrow-right', onSelect: () => void move(original, 1), disabled: index === members.length - 1 || busyId !== null },
          { label: 'Editar', icon: 'sh-pencil', onSelect: () => openEditDialog(original) },
          { label: original.isVisible ? 'Ocultar del público' : 'Mostrar en público', icon: original.isVisible ? 'sh-eye-off' : 'sh-eye', onSelect: () => void toggleVisibility(original, !original.isVisible), disabled: busyId !== null },
          { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => setDeletingMember(original) },
        ]} />
      ),
    },
  ]

  const empty = (
    <EmptyState data-slot="team-member-list-empty" title="Aún no hay integrantes registrados."
      action={<Button data-slot="button" type="button" tone="plain" icon="sh-plus" onClick={openCreateDialog}>Registrar el primero</Button>} />
  )

  return (
    <Stack gap={3} data-slot="team-member-list" className="ex-admin__page ex-admin__team-list">
      <Stack direction="row" justify="end">
        <Button data-slot="button" type="button" icon="sh-plus" onClick={openCreateDialog}>Nuevo integrante</Button>
      </Stack>
      <ListHeading total={members.length} />
      {isDesktop ? (
        <div className="ex-admin__table">
          <DataTable title="Listado" columns={columns} data={members}
            getRowId={(item) => item.id} loading={query.isPending}
            error={query.isError ? 'No se pudo cargar el equipo público. Verifica tu conexión e intenta nuevamente.' : undefined}
            onRowClick={openEditDialog} empty={empty} />
        </div>
      ) : query.isError ? (
        <Alert tone="error">No se pudo cargar el equipo público. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <Stack gap={2}>
          {query.isPending ? Array.from({ length: 4 }, (_, i) => <EntityCardSkeleton key={i} />)
            : members.length === 0 ? empty
            : members.map((member, index) => (
              <EntityCard key={member.id} kind="Nombre" title={member.name} onOpen={() => openEditDialog(member)}
                actionsLabel={`Acciones de ${member.name}`} actions={[
                  { label: 'Subir', icon: 'sh-arrow-right', onSelect: () => void move(member, -1), disabled: index === 0 || busyId !== null },
                  { label: 'Bajar', icon: 'sh-arrow-right', onSelect: () => void move(member, 1), disabled: index === members.length - 1 || busyId !== null },
                  { label: 'Editar', icon: 'sh-pencil', onSelect: () => openEditDialog(member) },
                  { label: member.isVisible ? 'Ocultar del público' : 'Mostrar en público', icon: member.isVisible ? 'sh-eye-off' : 'sh-eye', onSelect: () => void toggleVisibility(member, !member.isVisible), disabled: busyId !== null },
                  { label: 'Eliminar', icon: 'sh-trash', destructive: true, onSelect: () => setDeletingMember(member) },
                ]} details={[
                  { label: 'Cargo', value: member.position, wide: true },
                  { label: 'Perfil', value: <Badge tone="none" label={TEAM_MEMBER_PROFILE_LABELS[member.profile]} /> },
                  { label: 'Visible', value: (
                    <Stack direction="row" align="center" gap={2} onClick={(e) => e.stopPropagation()}>
                      <Button data-slot="switch" type="button" tone="ghost" role="switch" aria-checked={member.isVisible} disabled={busyId === member.id || patchMember.isPending}
                        onClick={() => void toggleVisibility(member, !member.isVisible)}
                        aria-label={member.isVisible ? `Ocultar a ${member.name}` : `Mostrar a ${member.name}`}>
                        {member.isVisible ? 'Sí' : 'No'}
                      </Button>
                    </Stack>
                  ) },
                ]} />
            ))}
        </Stack>
      )}

      {formOpen && <TeamMemberFormDialog open={formOpen} onClose={() => setFormOpen(false)} member={editingMember} />}

      <ConfirmDialog
        open={Boolean(deletingMember)}
        onClose={() => setDeletingMember(null)}
        onConfirm={confirmDelete}
        loading={deleteMember.isPending}
        title="Eliminar integrante"
        description={deletingMember && (
          <>¿Seguro que deseas eliminar a <strong>{deletingMember.name}</strong>? Esta acción no se puede deshacer.</>
        )}
      />
    </Stack>
  )
}

function MemberPhoto({ member, size }: { member: TeamMember; size: 'sm' | 'md' }) {
  const src = useTeamMemberPhoto(member)
  const box = cx('ex-admin__team-photo', size === 'sm' ? 'ex-admin__team-photo--sm' : 'ex-admin__team-photo--md')
  if (!src) {
    return <div aria-hidden="true" className={cx(box, 'ex-admin__team-initials')}>{initials(member.name)}</div>
  }
  return <img src={src} alt="" className={box} loading="lazy" />
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || '?'
}
