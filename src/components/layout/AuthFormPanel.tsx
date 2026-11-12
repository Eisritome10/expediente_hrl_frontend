import type { ReactNode } from 'react'

export function AuthFormPanel({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold text-text">{title}</h1>
      {description != null && <p className="mb-6 text-sm text-text-muted">{description}</p>}
      {children}
    </>
  )
}
