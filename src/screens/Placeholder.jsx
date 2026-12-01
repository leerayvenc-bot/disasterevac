export default function Placeholder({ title }) {
  return (
    <div className="dc">
      <div className="card" style={{ padding: 24, flex: 1 }}>
        <h2>{title}</h2>
        <p style={{ marginTop: 8, color: 'var(--color-text-muted)' }}>This screen is built next.</p>
      </div>
    </div>
  )
}
