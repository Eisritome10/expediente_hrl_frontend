import { useEffect } from 'react'
import { Icon, IconButton, Stack } from '@hrl/core-ui'
import type { Notification } from '@/lib/notify'

interface NotifyErrorToastProps {
  notification: Notification
  onClose: () => void
}

export function NotifyErrorToast({ notification, onClose }: NotifyErrorToastProps) {
  useEffect(() => {
    const timeout = window.setTimeout(onClose, notification.duration)
    return () => window.clearTimeout(timeout)
  }, [notification.duration, onClose])

  // hrl-nativo: aviso de error accesible, variante que no existe en Toast del kit.
  return (
    <Stack direction="row" align="center" gap={3} className="ex-notify-error" role="alert" aria-atomic="true">
      <Icon name="sh-crit" />
      <div className="ex-notify-content">
        <div>{notification.message}</div>
        {notification.description && <div className="ex-notify-description">{notification.description}</div>}
      </div>
      <IconButton className="ex-notify-close" icon="sh-close" aria-label="Cerrar notificación" onClick={onClose} />
    </Stack>
  )
}
