import { cx } from '@hrl/core-ui'

type FileVisualKind = 'pdf' | 'word' | 'text' | 'image' | 'sheet' | 'archive' | 'other'

function resolveExtension(name: string): string {
  const trimmed = name.trim()
  const dot = trimmed.lastIndexOf('.')
  if (dot <= 0 || dot === trimmed.length - 1) return ''
  return trimmed.slice(dot + 1).toLowerCase()
}

function resolveKind(extension: string): FileVisualKind {
  if (extension === 'pdf') return 'pdf'
  if (['doc', 'docx', 'odt', 'rtf'].includes(extension)) return 'word'
  if (['txt', 'md'].includes(extension)) return 'text'
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg'].includes(extension)) return 'image'
  if (['xls', 'xlsx', 'csv', 'ods'].includes(extension)) return 'sheet'
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(extension)) return 'archive'
  return 'other'
}

function FileGlyph({ kind }: { kind: FileVisualKind }) {
  if (kind === 'image') {
    return (
      <svg className="ex-file-visual__glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="currentColor" fillOpacity="0.12" />
        <circle cx="9" cy="9.5" r="1.5" fill="currentColor" stroke="none" />
        <path d="M5 17l4.3-4.3a1.2 1.2 0 0 1 1.7 0L13.5 15l2.2-2.2a1.2 1.2 0 0 1 1.7 0L19 14.5" />
      </svg>
    )
  }

  if (kind === 'archive') {
    return (
      <svg className="ex-file-visual__glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="5" width="17" height="14" rx="3" fill="currentColor" fillOpacity="0.12" />
        <path d="M12 5v14" strokeDasharray="2 2.5" />
        <rect x="10" y="9.5" width="4" height="3.5" rx="1" fill="currentColor" fillOpacity="0.22" />
      </svg>
    )
  }

  return (
    <svg className="ex-file-visual__glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8L14 3Z" fill="currentColor" fillOpacity="0.12" />
      <path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19" />
      {kind === 'pdf' && (
        <>
          <path d="M8.5 13h7" />
          <path d="M8.5 16.5h4.5" />
          <circle cx="15.5" cy="16.5" r="1" fill="currentColor" stroke="none" />
        </>
      )}
      {kind === 'word' && (
        <>
          <path d="M8.5 12h7" />
          <path d="M8.5 15h7" />
          <path d="M8.5 18h4.5" />
        </>
      )}
      {kind === 'text' && (
        <>
          <path d="M8.5 12.5h7" />
          <path d="M8.5 16h5.5" />
        </>
      )}
      {kind === 'sheet' && (
        <>
          <rect x="8.5" y="11.5" width="7" height="6" rx="1" />
          <path d="M8.5 14.5h7" />
          <path d="M12 11.5v6" />
        </>
      )}
      {kind === 'other' && (
        <path d="M9 14.5h6" />
      )}
    </svg>
  )
}

/** Representación estandarizada de documentos y adjuntos acorde a @hrl/core-ui. */
export function FileVisual({ name, className }: { name: string; className?: string }) {
  const extension = resolveExtension(name)
  const kind = resolveKind(extension)
  return (
    <span aria-hidden="true" className={cx('ex-file-visual', `ex-file-visual--${kind}`, className)}>
      <FileGlyph kind={kind} />
      <span className="ex-file-visual__extension">{extension || 'DOC'}</span>
    </span>
  )
}
