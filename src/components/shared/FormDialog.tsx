import { ignoreNonUserBlur } from '@/lib/field-blur'
import { useId, type ReactNode, type RefObject } from 'react'
import { cx, Dialog } from '@hrl/core-ui'
import { SharedDialogBody } from './SharedDialogBody'

interface FormDialogProps {
  title: string
  description?: ReactNode
  onClose(): void
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'dialog' | 'sheet'
  dismissible?: boolean
  initialFocus?: RefObject<HTMLElement | null>
  className?: string
  bodyClassName?: string
  onEscapeKeyDown?: (event: KeyboardEvent) => void
}

const noop = () => {}

export function FormDialog({ title, description, onClose, children, footer, size = 'md',
  variant = 'dialog', dismissible = true, initialFocus, className, bodyClassName, onEscapeKeyDown }: FormDialogProps) {
  const descriptionId = useId()
  const hasDescription = description !== undefined && description !== null
  return (
    <div className="ex-form-dialog-host" onBlurCapture={ignoreNonUserBlur} onSubmit={(event) => event.stopPropagation()}>
      <Dialog title={title} onClose={dismissible ? onClose : noop} closeButton={dismissible} maxWidth="none" footer={footer ?? undefined}>
        <SharedDialogBody onClose={onClose} blocking={!dismissible} initialFocus={initialFocus} onEscapeKeyDown={onEscapeKeyDown}
          describedBy={hasDescription ? descriptionId : null}
          className={cx('ex-form-dialog', `ex-form-dialog--${size}`, variant === 'sheet' && 'ex-sheet-marker', className)}>
          {hasDescription && <div id={descriptionId} className="ex-form-dialog__description">{description}</div>}
          <div data-slot="form-dialog-body" className={cx('ex-form-dialog__body', bodyClassName)}>{children}</div>
        </SharedDialogBody>
      </Dialog>
    </div>
  )
}
