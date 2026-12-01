import './Button.css'

export default function Button({
  variant = 'primary', size = 'md', loading = false, fullWidth = false,
  icon = null, className = '', disabled = false, children, ...rest
}) {
  const cls = ['btn', `btn--${variant}`, size === 'lg' && 'btn--lg', fullWidth && 'btn--full', className]
    .filter(Boolean).join(' ')
  return (
    <button className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className="spinner btn__spinner" aria-hidden="true" /> : icon}
      {children}
    </button>
  )
}
