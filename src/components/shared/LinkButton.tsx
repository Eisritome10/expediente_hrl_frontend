import { cx, Icon, type ButtonProps } from '@hrl/core-ui'
import { Link, type LinkProps } from 'react-router-dom'

type LinkButtonProps = LinkProps & Pick<ButtonProps, 'tone' | 'size' | 'icon'>

const tones = {
  cta: 'hrl-btn--cta',
  blue: 'hrl-btn--blue',
  ghost: 'hrl-btn--ghost',
  danger: 'hrl-btn--peligro',
  plain: '',
  link: 'hrl-btn--enlace',
}

export function LinkButton({ to, tone = 'cta', size = 'md', icon, children, className, ...props }: LinkButtonProps) {
  return (
    <Link to={to} className={cx('hrl-btn', tones[tone], size === 'sm' && 'hrl-btn--mini', 'ex-link-button', className)} {...props}>
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : 16} />}
      {children}
    </Link>
  )
}
