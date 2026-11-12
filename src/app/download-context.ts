import { createContext } from 'react'

export interface DownloadTaskApi {
  run: <T>(label: string, task: () => Promise<T>) => Promise<T>
}

export const DownloadContext = createContext<DownloadTaskApi | null>(null)
