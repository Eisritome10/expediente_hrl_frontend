import { useMemo, useRef, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Trash2, UserPlus } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { COMMITTEE_COLOR_CLASSES } from '@/features/protocolos/components/committee-colors'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusBadge } from '@/components/shared/status-badge'
import { DataTable, DataTableRowActions, DataTableToolbar } from '@/components/shared/data-table'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteUser, useUsersList } from '@/hooks/useUsers'
import { useAuth } from '@/hooks/useAuth'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { UserFormDialog } from '@/pages/users/UserFormDialog'
import { LinkResearcherDialog } from '@/pages/users/LinkResearcherDialog'
import { FILTERABLE_USER_ROLES, USER_ROLE_LABELS } from '@/pages/users/user-roles'
import { matchesUserSearch } from '@/pages/users/user-search'
import type { UserRole } from '@/types/auth'
import type { User } from '@/types/entities'

const PAGE_SIZE = 8
const SEARCH_FETCH_LIMIT = 100

export function UsersListPage() {
  const { user: currentUser } = useAuth()
  const canManageUsers = currentUser?.role === 'SUPERADMIN'
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [deletingUser, setDeletingUser] = useState<User | null>(null)
  const [linkingUser, setLinkingUser] = useState<User | null>(null)

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const handleRoleChange = (role: UserRole | '') => {
    setSelectedRole(role)
    setPage(1)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useUsersList(
    isSearching
      ? { page: 1, limit: SEARCH_FETCH_LIMIT, role: selectedRole || undefined }
      : { page, limit: PAGE_SIZE, role: selectedRole || undefined },
  )
  const deleteUser = useDeleteUser()

  const filteredUsers = useMemo(
    () => (isSearching && data ? data.data.filter((user) => matchesUserSearch(user, searchTerm)) : null),
    [isSearching, data, searchTerm],
  )

  const visibleUsers = isSearching
    ? (filteredUsers ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredUsers?.length ?? 0 }
    : data?.meta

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

  const columns: ColumnDef<User>[] = [
    { accessorKey: 'username', meta: { label: 'Usuario', mono: true, className: 'text-xs' } },
    { accessorKey: 'fullName', meta: { label: 'Nombre completo' } },
    { id: 'role', meta: { label: 'Rol' }, cell: ({ row: { original: user } }) => (
      <div data-slot="user-roles" className="flex flex-col items-start gap-1">
        {(user.roles ?? []).map((role) => role === 'CIC' || role === 'CIEI'
          ? <Badge key={role} className={COMMITTEE_COLOR_CLASSES[role]}>{USER_ROLE_LABELS[role]}</Badge>
          : <StatusBadge key={role} tone={role === 'SUPERADMIN' ? 'info' : 'neutral'}>{USER_ROLE_LABELS[role]}</StatusBadge>)}
        {!user.roles?.length && <StatusBadge tone="neutral">Sin rol</StatusBadge>}
      </div>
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
    <div data-slot="user-list" className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4">
      <DataTableToolbar search={{
        inputRef: searchRef, value: searchInput, onChange: handleSearchChange,
        label: 'Buscar usuario', placeholder: 'Buscar por usuario, nombre o correo...',
      }} actions={
        <Button onClick={openCreateDialog}><Plus aria-hidden="true" />Nuevo usuario</Button>
      }>
        <Select value={selectedRole || 'all'} onValueChange={(value) => handleRoleChange(value === 'all' ? '' : value as UserRole)}>
          <SelectTrigger aria-label="Filtrar por rol" className="w-full sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los roles</SelectItem>
            {FILTERABLE_USER_ROLES.map((role) => (
              <SelectItem key={role} value={role}>{USER_ROLE_LABELS[role]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </DataTableToolbar>

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar la lista de usuarios. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable onRowClick={canManageUsers ? openEditDialog : undefined} title="Listado" columns={columns} data={visibleUsers} getRowId={(user) => user.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <div data-slot="user-list-empty" className="flex flex-col items-start gap-3 text-left">
              <strong data-slot="user-list-empty-title" className="text-sm font-semibold">{isSearching || selectedRole
                ? 'No se encontraron usuarios con los filtros aplicados.'
                : 'Aún no hay usuarios registrados.'}</strong>
              {!isSearching && !selectedRole && (
                <Button variant="ghost" onClick={openCreateDialog}><Plus aria-hidden="true" />Registrar el primero</Button>
              )}
            </div>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }} />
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
