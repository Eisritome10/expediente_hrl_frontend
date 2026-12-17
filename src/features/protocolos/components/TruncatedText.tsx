import { useState } from 'react'
import { Button, cx } from '@hrl/core-ui'

export function TruncatedText({ text, threshold = 400, className }: { text: string; threshold?: number; className?: string }) {
  const [expanded, setExpanded] = useState(false)
  const truncatable = text.length > threshold

  // hrl-nativo: el truncado del kit usa tooltip y no permite expandir el texto multilínea.
  return <div className={cx('ex-protocolo-truncated', className)}>
    <p className="ex-protocolo-truncated__text">{truncatable && !expanded ? `${text.slice(0, threshold)}…` : text}</p>
    {truncatable && <Button type="button" tone="link" className="ex-protocolo-truncated__toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
      {expanded ? 'Ver menos' : 'Ver más'}
    </Button>}
  </div>
}
