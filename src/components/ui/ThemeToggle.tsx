import { MoonIcon, SunIcon } from '@phosphor-icons/react'
import { Toggle } from '@/components/shadcn/toggle'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'
import { useTheme } from '@/lib/theme'

/** Alterna claro y oscuro. `tone="onDark"` es para las cabeceras verdes, donde el botón va en blanco. */
export function ThemeToggle({ tone = 'default', className }: { tone?: 'default' | 'onDark'; className?: string }) {
  const { isDark, toggle } = useTheme()
  const Icon = isDark ? SunIcon : MoonIcon

  return (
    <Tooltip content={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} side="bottom">
      <Toggle
        pressed={isDark}
        onPressedChange={toggle}
        aria-label="Modo oscuro"
        className={cn(
          'size-10 rounded-lg transition-colors focus-visible:ring-brand-500/50',
          tone === 'onDark'
            ? 'text-white hover:bg-white/15 focus-visible:ring-white/60 data-[state=on]:bg-transparent data-[state=on]:hover:bg-white/15'
            : 'text-text-muted hover:bg-wash hover:text-text data-[state=on]:bg-transparent data-[state=on]:hover:bg-wash',
          className,
        )}
      >
        <Icon size={20} aria-hidden />
      </Toggle>
    </Tooltip>
  )
}
