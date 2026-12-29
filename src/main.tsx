import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div
          id="app-error-boundary"
          style={{
            padding: '2rem',
            fontFamily: 'system-ui, sans-serif',
            maxWidth: 680,
            margin: '3rem auto',
            borderRadius: 16,
            border: '1px solid #FCA5A5',
            background: '#FEF2F2',
            color: '#7F1D1D',
          }}
        >
          <h2 style={{ marginTop: 0 }}>FuseRay Runtime Recovery</h2>
          <pre
            style={{
              whiteSpace: 'pre-wrap',
              fontSize: 12,
              background: '#FFFFFF',
              padding: 12,
              borderRadius: 8,
              overflowX: 'auto',
            }}
          >
            {this.state.error.message}
            {'\n'}
            {this.state.error.stack}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: 8,
              border: 0,
              background: '#DC2626',
              color: '#FFFFFF',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Muat Ulang / Reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    const key = 'fuseray-chunk-reloaded'
    try {
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, '1')
        event.preventDefault()
        window.location.reload()
      }
    } catch {
      window.location.reload()
    }
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
)
