import { useCallback, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { IconButton, Toast } from '@hrl/core-ui'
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
      <div className="hrl-portal ex-notify-host">
        <NotifyErrorToast key={notification.key} notification={notification} onClose={close} />
      </div>,
      document.body,
    )
  }

  // hrl-nativo: contenido compuesto para conservar la descripción y el cierre en Toast.
  const message = (
    <div className="ex-notify-success">
      <div className="ex-notify-content">
        <div>{notification.message}</div>
        {notification.description && <div className="ex-notify-description">{notification.description}</div>}
      </div>
      <IconButton className="ex-notify-close" icon="sh-close" aria-label="Cerrar notificación" onClick={close} />
    </div>
  )

  // Toast ya crea su propio portal con la clase hrl-portal.
  return <Toast key={notification.key} message={message} duration={notification.duration} onClose={close} />
}
