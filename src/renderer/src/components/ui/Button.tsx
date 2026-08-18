import type { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'icon'
}

export default function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps): React.JSX.Element {
  return <button type={type} className={`btn btn-${variant} ${className}`.trim()} {...props} />
}
