export interface NotifyOptions {
  description?: string
  duration?: number
  id?: string | number
}

export interface Notification {
  key: number
  id: string | number
  type: 'success' | 'error'
  message: string
  description?: string
  duration: number
}

let sequence = 0
let queue: Notification[] = []
const listeners = new Set<() => void>()

function publish() {
  listeners.forEach((listener) => listener())
}

function enqueue(type: Notification['type'], message: string, options: NotifyOptions = {}) {
  const key = ++sequence
  const notification: Notification = {
    key,
    id: options.id ?? key,
    type,
    message,
    description: options.description,
    duration: options.duration ?? 4500,
  }
  const existing = queue.findIndex((item) => item.id === notification.id)
  // Una actualización por id conserva su lugar en la cola.
  queue = existing < 0
    ? [...queue, notification]
    : queue.map((item, index) => index === existing ? notification : item)
  publish()
  return notification.id
}

export const notify = {
  success: (message: string, options?: NotifyOptions) => enqueue('success', message, options),
  error: (message: string, options?: NotifyOptions) => enqueue('error', message, options),
}

export const notifyStore = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
  // El snapshot estable evita reiniciar el aviso visible al encolar otros.
  getSnapshot: () => queue[0],
  getServerSnapshot: () => undefined,
  dismiss(key: number) {
    queue = queue.filter((item) => item.key !== key)
    publish()
  },
}
