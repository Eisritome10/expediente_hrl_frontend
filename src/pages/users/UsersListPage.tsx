import { useRef, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { useIsDesktop } from '@/hooks/useIsDesktop'
import { Pencil, Plus, Trash2, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { StatusBadge } from '@/components/shared/status-badge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EntityCard, EntityCardSkeleton } from '@/components/shared/list/EntityCard'
import { InfiniteList } from '@/components/shared/list/InfiniteList'
import { ListHeading } from '@/components/shared/list/ListHeading'
import { ListToolbar } from '@/components/shared/list/ListToolbar'
import { NewEntityButton } from '@/components/shared/list/NewEntityButton'
import { SingleSelectListFilter } from '@/components/shared/list/SingleSelectListFilter'
import { useListSearch } from '@/hooks/useListSearch'
import { useResetScrollOnChange } from '@/hooks/useResetScrollOnChange'
import { useDeleteUser, useInfiniteUsersList, usePagedUsersList } from '@/hooks/useUsers'
import { useAuth } from '@/hooks/useAuth'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { UserFormDialog } from '@/pages/users/UserFormDialog'
import { LinkResearcherDialog } from '@/pages/users/LinkResearcherDialog'
import { FILTERABLE_USER_ROLES, USER_ROLE_LABELS } from '@/pages/users/user-roles'
import type { UserRole } from '@/types/auth'
import type { User } from '@/types/entities'

export function UsersListPage() {
  const { user: currentUser } = useAuth()
  const canManageUsers = currentUser?.role === 'SUPERADMIN'
  const isDesktop = useIsDesktop()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [searchInput, setSearchInput] = useState('')
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [deletingUser, setDeletingUser] = useState<User | null>(null)
  const [linkingUser, setLinkingUser] = useState<User | null>(null)

  const search = useListSearch(searchInput)
  const filters = { search, role: selectedRole || undefined }
  const hasCriteria = Boolean(search || selectedRole)
  const deleteUser = useDeleteUser()

  const openCreateDialog = () => {
    setEditingUser(null)
    setFormOpen(true)
  }

  const openEditDialog = (user: User) => {
    setEditingUser(user)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingUser) return
    await deleteUser.mutateAsync(deletingUser.id)
    setDeletingUser(null)
  }

  const empty = <div data-slot="user-list-empty" className="flex flex-col items-start gap-3 text-left">
    <strong data-slot="user-list-empty-title" className="text-sm font-semibold">{hasCriteria
      ? 'No se encontraron usuarios con los filtros aplicados.'
      : 'Aún no hay usuarios registrados.'}</strong>
    {!hasCriteria && (
      <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
    )}
  </div>

  const columns: ColumnDef<User>[] = [
    { accessorKey: 'username', meta: { label: 'Usuario', mono: true, className: 'text-xs' } },
    { accessorKey: 'fullName', meta: { label: 'Nombre completo' } },
    { id: 'role', meta: { label: 'Rol' }, cell: ({ row: { original: user } }) => (
      <UserRoles user={user} />
    ) },
    { accessorKey: 'status', meta: { label: 'Estado' }, cell: ({ row: { original: user } }) => (
      <StatusBadge tone={user.status === 'ACTIVE' ? 'success' : 'danger'}>{user.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}</StatusBadge>
    ) },
    ...(canManageUsers ? [{ id: 'actions', meta: { label: 'Acciones', align: 'right' as const }, cell: ({ row: { original: user } }: { row: { original: User } }) => (
      <DataTableRowActions label={`Acciones de ${user.username}`} actions={[
        ...(!user.profileId ? [{ label: 'Vincular con perfil', icon: UserPlus, onSelect: () => setLinkingUser(user) }] : []),
        { label: 'Editar usuario', icon: Pencil, onSelect: () => openEditDialog(user) },
        ...(!(user.hasProtocols && user.roles?.includes('INVESTIGADOR'))
          ? [{ label: 'Eliminar usuario', icon: Trash2, destructive: true, onSelect: () => setDeletingUser(user) }] : []),
      ]} />
    ) }] : []),
  ]

  return (
    <div data-slot="user-list" className="flex min-w-0 flex-col gap-3 [&_[data-slot=entity-card]_h3]:line-clamp-none">
      <div className="flex justify-end">
        <NewEntityButton shortLabel="Nuevo" label="Nuevo usuario" onClick={openCreateDialog} />
      </div>
      <ListToolbar searchRef={searchRef} search={searchInput} onSearchChange={setSearchInput}
        searchLabel="Buscar usuario" placeholder="Buscar por usuario, nombre o correo..."
        filters={<SingleSelectListFilter<UserRole> value={selectedRole} onApply={setSelectedRole}
          label="Rol" allLabel="Todos los roles" ariaLabel="Filtrar por rol"
          description="Filtra por rol." options={FILTERABLE_USER_ROLES.map((role) => ({ value: role, label: USER_ROLE_LABELS[role] }))} />}
        chips={selectedRole ? [{ key: 'role', label: USER_ROLE_LABELS[selectedRole] }] : []}
        onRemoveChip={() => setSelectedRole('')} />
      {isDesktop ? (
        <DesktopUsers filters={filters} columns={columns} onEdit={canManageUsers ? openEditDialog : undefined} empty={empty} />
      ) : (
        <MobileUsers filters={filters} onEdit={openEditDialog} onDelete={setDeletingUser} empty={empty} canManageUsers={canManageUsers} onLink={setLinkingUser} />
      )}

      {formOpen && <UserFormDialog open={formOpen} onClose={() => setFormOpen(false)} user={editingUser} />}
      {linkingUser && <LinkResearcherDialog open onClose={() => setLinkingUser(null)} user={linkingUser} />}

      <ConfirmDialog open={Boolean(deletingUser)} onClose={() => setDeletingUser(null)}
        onConfirm={confirmDelete} loading={deleteUser.isPending} title="Eliminar usuario"
        description={deletingUser && (
          <>
            ¿Seguro que deseas eliminar la cuenta <strong>{deletingUser.username}</strong>? Esta acción no se puede
            deshacer.
          </>
        )} />
    </div>
  )
}

type UsersFilters = { search?: string; role?: UserRole }

function DesktopUsers({ filters, columns, onEdit, empty }: {
  filters: UsersFilters
  columns: ColumnDef<User>[]
  onEdit?(item: User): void
  empty: ReactNode
}) {
  const list = usePagedUsersList(filters)
  return <>
    <ListHeading total={list.meta?.total} />
    {list.isError ? (
      <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de usuarios. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
    ) : (
      <div className="[&_[data-slot=card-header]]:hidden" onClickCapture={(event) => {
        const target = event.target
        if (target instanceof Element && !target.closest('button, a, input, select, textarea, [role="button"]')) {
          target.closest('tr')?.focus()
        }
      }}>
        <DataTable title="Listado" columns={columns} data={list.items}
          getRowId={(item) => item.id} loading={list.isPending} loadingRows={8}
          onRowClick={onEdit} empty={empty}
          pagination={list.meta && { meta: list.meta, onPageChange: list.setPage }} />
      </div>
    )}
  </>
}

function MobileUsers({ filters, onEdit, onDelete, empty, canManageUsers, onLink }: {
  filters: UsersFilters
  onEdit(item: User): void
  onDelete(item: User): void
  empty: ReactNode
  canManageUsers: boolean
  onLink(item: User): void
}) {
  const list = useInfiniteUsersList(filters)
  useResetScrollOnChange(JSON.stringify(filters))
  return <>
    <ListHeading total={list.total} />
    <InfiniteList list={list}
      renderItem={(user) => (
        <EntityCard kind="Nombre completo" title={user.fullName} onOpen={canManageUsers ? () => onEdit(user) : undefined}
          actionsLabel={`Acciones de ${user.username}`} actions={canManageUsers ? [
            ...(!user.profileId ? [{ label: 'Vincular con perfil', icon: UserPlus, onSelect: () => onLink(user) }] : []),
            { label: 'Editar usuario', icon: Pencil, onSelect: () => onEdit(user) },
            ...(!(user.hasProtocols && user.roles?.includes('INVESTIGADOR'))
              ? [{ label: 'Eliminar usuario', icon: Trash2, destructive: true, onSelect: () => onDelete(user) }] : []),
          ] : []} details={[
            { label: 'Usuario', wide: true, value: <span className="font-mono tabular-nums text-xs">{user.username}</span> },
            { label: 'Rol', wide: true, value: <UserRoles user={user} /> },
            { label: 'Estado', value: <StatusBadge tone={user.status === 'ACTIVE' ? 'success' : 'danger'}>{user.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}</StatusBadge> },
          ]} />
      )}
      renderSkeleton={() => <EntityCardSkeleton />}
      noun="usuarios" loadingLabel="Cargando usuarios…"
      errorMessage="No se pudo cargar la lista de usuarios. Verifica tu conexión e intenta nuevamente."
      nextErrorMessage="No se pudieron cargar más usuarios."
      empty={empty} />
  </>
}

function UserRoles({ user }: { user: User }) {
  return (
      <div data-slot="user-roles" className="flex flex-col items-start gap-1">
        {(user.roles ?? []).map((role) => role === 'CIC' || role === 'CIEI'
          ? <Badge key={role} className={COMMITTEE_COLOR_CLASSES[role]}>{USER_ROLE_LABELS[role]}</Badge>
          : <StatusBadge key={role} tone={role === 'SUPERADMIN' ? 'info' : 'neutral'}>{USER_ROLE_LABELS[role]}</StatusBadge>)}
        {!user.roles?.length && <StatusBadge tone="neutral">Sin rol</StatusBadge>}
      </div>
  )
}
