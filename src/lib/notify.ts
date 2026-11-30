import { toast } from 'sonner'

export interface NotifyOptions {
  description?: string
  duration?: number
  id?: string | number
}

function show(type: 'success' | 'error', message: string, options: NotifyOptions = {}): string | number {
  return toast[type](message, {
    description: options.description,
    duration: options.duration ?? 4500,
    ...(options.id !== undefined ? { id: options.id } : {}),
  })
}

export const notify = {
  success: (message: string, options?: NotifyOptions): string | number => show('success', message, options),
  error: (message: string, options?: NotifyOptions): string | number => show('error', message, options),
}
