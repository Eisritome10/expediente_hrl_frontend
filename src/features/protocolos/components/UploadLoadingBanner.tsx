import { cx } from '@hrl/core-ui'

/** Indicador accesible de subida en curso, con spinner CSS y detalle opcional. */
export function UploadLoadingBanner({ label, detail, compact = false, className }: {
  label: string
  detail?: string
  compact?: boolean
  className?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cx('ex-upload-banner', compact && 'ex-upload-banner--compact', className)}
    >
      <span aria-hidden="true" className="ex-upload-spinner" />
      <div className="ex-upload-banner__text">
        <p className="ex-upload-banner__label">{label}</p>
        {detail && <p className="ex-upload-banner__detail">{detail}</p>}
      </div>
    </div>
  )
}
