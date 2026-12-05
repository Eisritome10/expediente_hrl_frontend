import { useMemo, useRef, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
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
      cell: ({ row: { original } }) => <Badge variant="secondary">{TEAM_MEMBER_PROFILE_LABELS[original.profile]}</Badge>,
    },
    {
      id: 'isVisible',
      meta: { label: 'Visible' },
      cell: ({ row: { original } }) => (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Switch
            checked={original.isVisible}
            disabled={busyId === original.id || patchMember.isPending}
            onCheckedChange={(checked) => void toggleVisibility(original, checked === true)}
            aria-label={original.isVisible ? `Ocultar a ${original.name}` : `Mostrar a ${original.name}`}
          />
          <span className="text-xs text-muted-foreground">{original.isVisible ? 'Sí' : 'No'}</span>
        </div>
      ),
    },
    {
      id: 'actions',
      meta: { label: 'Acciones', align: 'right' },
      cell: ({ row: { original, index } }) => (
        <DataTableRowActions label={`Acciones de ${original.name}`} actions={[
          { label: 'Subir', icon: ArrowUp, onSelect: () => void move(original, -1), disabled: index === 0 || busyId !== null },
          { label: 'Bajar', icon: ArrowDown, onSelect: () => void move(original, 1), disabled: index === members.length - 1 || busyId !== null },
          { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(original) },
          { label: original.isVisible ? 'Ocultar del público' : 'Mostrar en público', icon: original.isVisible ? EyeOff : Eye, onSelect: () => void toggleVisibility(original, !original.isVisible), disabled: busyId !== null },
          { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingMember(original) },
        ]} />
      ),
    },
  ]

  const empty = (
    <div data-slot="team-member-list-empty" className="flex flex-col items-start gap-3 text-left">
      <strong className="text-sm font-semibold">Aún no hay integrantes registrados.</strong>
      <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
    </div>
  )

  return (
    <div data-slot="team-member-list" className="flex min-w-0 flex-col gap-3">
      <div className="flex justify-end">
        <Button onClick={openCreateDialog}><Plus aria-hidden="true" />Nuevo integrante</Button>
      </div>
      <ListHeading total={members.length} />
      {query.isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar el equipo público. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : isDesktop ? (
        <div className="[&_[data-slot=card-header]]:hidden">
          <DataTable title="Listado" columns={columns} data={members}
            getRowId={(item) => item.id} loading={query.isPending} loadingRows={6}
            onRowClick={openEditDialog} empty={empty} />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {query.isPending ? Array.from({ length: 4 }, (_, i) => <EntityCardSkeleton key={i} />)
            : members.length === 0 ? empty
            : members.map((member, index) => (
              <EntityCard key={member.id} kind="Nombre" title={member.name} onOpen={() => openEditDialog(member)}
                actionsLabel={`Acciones de ${member.name}`} actions={[
                  { label: 'Mover arriba', icon: ArrowUp, onSelect: () => void move(member, -1), disabled: index === 0 || busyId !== null },
                  { label: 'Mover abajo', icon: ArrowDown, onSelect: () => void move(member, 1), disabled: index === members.length - 1 || busyId !== null },
                  { label: 'Editar', icon: Pencil, onSelect: () => openEditDialog(member) },
                  { label: member.isVisible ? 'Ocultar del público' : 'Mostrar en público', icon: member.isVisible ? EyeOff : Eye, onSelect: () => void toggleVisibility(member, !member.isVisible), disabled: busyId !== null },
                  { label: 'Eliminar', icon: Trash2, destructive: true, onSelect: () => setDeletingMember(member) },
                ]} details={[
                  { label: 'Cargo', value: member.position, wide: true },
                  { label: 'Perfil', value: <Badge variant="secondary">{TEAM_MEMBER_PROFILE_LABELS[member.profile]}</Badge> },
                  { label: 'Visible', value: (
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <Switch checked={member.isVisible} disabled={busyId === member.id || patchMember.isPending}
                        onCheckedChange={(checked) => void toggleVisibility(member, checked === true)}
                        aria-label={member.isVisible ? `Ocultar a ${member.name}` : `Mostrar a ${member.name}`} />
                      <span className="text-xs text-muted-foreground">{member.isVisible ? 'Sí' : 'No'}</span>
                    </div>
                  ) },
                ]} />
            ))}
        </div>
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
    </div>
  )
}

function MemberPhoto({ member, size }: { member: TeamMember; size: 'sm' | 'md' }) {
  const src = useTeamMemberPhoto(member)
  const box = size === 'sm' ? 'size-10' : 'size-16'
  if (!src) {
    return <div aria-hidden="true" className={`${box} flex items-center justify-center bg-muted text-[10px] font-medium text-muted-foreground`}>{initials(member.name)}</div>
  }
  return <img src={src} alt="" className={`${box} object-cover bg-muted`} loading="lazy" />
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || '?'
}
