import { notify } from '@/lib/notify'
import { downloadMyProtocolEthicsCertificate } from '@/api/protocols'
import { useDownloadTask } from '@/hooks/useDownloadTask'

export function useDownloadMyCertificate() {
  const { run } = useDownloadTask()

  return async function download(protocol: { id: string; expedientNumber: string }) {
    try {
      const file = await run('Descargando constancia…', () => downloadMyProtocolEthicsCertificate(protocol.id))
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `constancia-etica-${protocol.expedientNumber}.pdf`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      notify.error('No se pudo descargar la constancia. Intenta nuevamente.')
    }
  }
}
