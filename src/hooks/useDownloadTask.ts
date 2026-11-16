import { useContext } from 'react'
import { DownloadContext, type DownloadTaskApi } from '@/app/download-context'

export function useDownloadTask(): DownloadTaskApi {
  const ctx = useContext(DownloadContext)
  if (!ctx) throw new Error('useDownloadTask debe usarse dentro de DownloadProvider')
  return ctx
}
