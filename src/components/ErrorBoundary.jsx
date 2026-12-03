import { Component } from 'react'
import Button from './Button'

// Keeps one broken screen from turning the whole app white.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="card" role="alert" style={{ margin: 24, padding: 24, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
        <strong style={{ fontSize: 18 }}>Something went wrong on this screen</strong>
        <span style={{ color: 'var(--color-text-muted)' }}>Reload the page to try again.</span>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </div>
    )
  }
}
