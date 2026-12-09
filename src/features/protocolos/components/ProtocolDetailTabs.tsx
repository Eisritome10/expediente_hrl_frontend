import { useId, type ReactNode } from 'react'
import { Tabs, Grid, Stack } from '@hrl/core-ui'

export function ProtocolDetailTabs({ value, onChange, count, information, observations, history }: {
  value: string; onChange: (value: string) => void; count: number; information: ReactNode; observations: ReactNode; history: ReactNode
}) {
  const tabsId = useId()
  const keys = ['information', 'observations', 'history']
  return <Stack gap={5} className="ex-protocolo-status__min">
    <div className="ex-protocolo-detail-tabs" ref={(element) => {
      const list = element?.querySelector('.hrl-tabs')
      if (!list) return
      list.setAttribute('role', 'tablist')
      list.setAttribute('aria-label', 'Consultar protocolo')
      const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>('button'))
      buttons.forEach((button, index) => {
        const key = keys[index]
        button.setAttribute('role', 'tab')
        button.setAttribute('aria-selected', String(key === value))
        button.setAttribute('aria-controls', `${tabsId}-panel-${key}`)
        button.id = `${tabsId}-tab-${key}`
        button.tabIndex = key === value ? 0 : -1
        button.onkeydown = (event) => {
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
            : event.key === 'ArrowRight' ? (index + 1) % buttons.length
            : event.key === 'ArrowLeft' ? (index + buttons.length - 1) % buttons.length : null
          if (next === null) return
          event.preventDefault()
          buttons[next].click()
          buttons[next].focus()
        }
      })
    }}>
      <Tabs active={value} onChange={onChange} tabs={[
        { key: 'information', label: 'Información' },
        {
          key: 'observations',
          label: (
            <span className="ex-protocolo-detail-tab-label">
              Observaciones
              <span className="ex-protocolo-detail-tab-count">{count}</span>
            </span>
          ),
        },
        { key: 'history', label: 'Historial' },
      ]} />
    </div>
    {keys.includes(value) && <Grid key={value} columns={1} gap={5} className="ex-protocolo-status__min" id={`${tabsId}-panel-${value}`} role="tabpanel" tabIndex={0} aria-labelledby={`${tabsId}-tab-${value}`}>
      {value === 'information' ? information : value === 'observations' ? observations : history}
    </Grid>}
  </Stack>
}
