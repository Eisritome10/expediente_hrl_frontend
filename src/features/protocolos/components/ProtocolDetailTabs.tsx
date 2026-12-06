import type { ReactNode } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'

export function ProtocolDetailTabs({ value, onChange, count, information, observations, history }: {
  value: string; onChange: (value: string) => void; count: number; information: ReactNode; observations: ReactNode; history: ReactNode
}) {
  return <Tabs value={value} onValueChange={onChange} className="min-w-0 gap-5">
    <div className="min-w-0 overflow-x-auto"><TabsList aria-label="Consultar protocolo" className="w-max min-w-full flex-nowrap group-data-[orientation=horizontal]/tabs:h-auto">
      <TabsTrigger value="information" className="min-h-11 shrink-0 whitespace-nowrap">Información</TabsTrigger>
      <TabsTrigger value="observations" className="min-h-11 shrink-0 whitespace-nowrap">Observaciones <Badge variant="secondary">{count}</Badge></TabsTrigger>
      <TabsTrigger value="history" className="min-h-11 shrink-0 whitespace-nowrap">Historial</TabsTrigger>
    </TabsList></div>
    <TabsContent value="information" className="grid min-w-0 gap-5">{information}</TabsContent>
    <TabsContent value="observations" className="grid min-w-0 gap-5">{observations}</TabsContent>
    <TabsContent value="history" className="grid min-w-0 gap-5">{history}</TabsContent>
  </Tabs>
}
