import { useCallback, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { IconButton, Stack, Toast } from '@hrl/core-ui'
import { NotifyErrorToast } from '@/components/shared/NotifyErrorToast'
import { notifyStore } from '@/lib/notify'

export function NotifyHost() {
  const notification = useSyncExternalStore(
    notifyStore.subscribe,
    notifyStore.getSnapshot,
    notifyStore.getServerSnapshot,
  )
  const close = useCallback(() => {
    if (notification) notifyStore.dismiss(notification.key)
  }, [notification])

  if (!notification) return null

  if (notification.type === 'error') {
    // hrl-nativo: contenedor del portal propio; el kit no ofrece avisos de error.
    return createPortal(
      <Stack direction="row" justify="center" className="hrl-portal ex-notify-host" role="region" aria-label="Notificaciones">
        <NotifyErrorToast key={notification.key} notification={notification} onClose={close} />
      </Stack>,
      document.body,
    )
  }

  // hrl-nativo: contenido compuesto para conservar la descripción y el cierre en Toast.
  const message = (
    <Stack direction="row" align="center" gap={3} className="ex-notify-success" role="region" aria-label="Notificaciones">
      <div className="ex-notify-content">
        <div>{notification.message}</div>
        {notification.description && <div className="ex-notify-description">{notification.description}</div>}
      </div>
      <IconButton className="ex-notify-close" icon="sh-close" aria-label="Cerrar notificación" onClick={close} />
    </Stack>
  )

  // Toast ya crea su propio portal con la clase hrl-portal.
  return <Toast key={notification.key} message={message} duration={notification.duration} onClose={close} />
}
