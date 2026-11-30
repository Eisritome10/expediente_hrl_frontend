import { useEffect, useState } from 'react'

export function useSubmitDelay(active: boolean): number {
  const [delay, setDelay] = useState(2)
  useEffect(() => {
    if (!active) return
    const first = window.setTimeout(() => setDelay(1), 1000)
    const second = window.setTimeout(() => setDelay(0), 2000)
    return () => {
      window.clearTimeout(first)
      window.clearTimeout(second)
    }
  }, [active])
  return active ? delay : 0
}
