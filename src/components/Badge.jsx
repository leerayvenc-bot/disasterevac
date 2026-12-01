import './Badge.css'

export default function Badge({ variant = 'normal', icon = null, children }) {
  return (
    <span className={`badge badge--${variant}`}>
      {icon}
      {children}
    </span>
  )
}
