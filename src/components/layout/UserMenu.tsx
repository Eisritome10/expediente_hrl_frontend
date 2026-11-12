import { Link } from 'react-router-dom'
import { SignOutIcon, CaretDownIcon, GearIcon } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/shadcn/dropdown-menu'
import { Blobatar } from '@/components/ui/Blobatar'
import { useAuth } from '@/hooks/useAuth'
import { NAV_SETTINGS } from '@/lib/navigation'
import { getUserDisplayName } from '@/lib/user-display'

export function UserMenu() {
  const { user, logout } = useAuth()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Menú de ${getUserDisplayName(user)}`}
          className="flex h-10 items-center gap-2 rounded-lg px-2 text-sm text-text transition-colors hover:bg-surface-muted sm:px-2.5"
        >
          <Blobatar seed={user?.id ?? 'usuario'} size={32} />
          <span className="hidden font-medium sm:inline">{getUserDisplayName(user)}</span>
          <CaretDownIcon size={14} className="hidden sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="font-semibold text-text">
          {getUserDisplayName(user)}
          {user?.email && (
            <span className="block text-xs font-normal text-text-muted">{user.email}</span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to={NAV_SETTINGS.to}>
            <GearIcon size={16} />
            {NAV_SETTINGS.label}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={logout}>
          <SignOutIcon size={16} />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
