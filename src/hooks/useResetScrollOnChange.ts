import { useEffect, useRef } from 'react'

export function useResetScrollOnChange(key: string): void {
  const previous = useRef(key)
  useEffect(() => {
    if (previous.current !== key) {
      previous.current = key
      window.scrollTo({ top: 0 })
    }
  }, [key])
  useEffect(() => () => { window.scrollTo({ top: 0 }) }, [])
}
