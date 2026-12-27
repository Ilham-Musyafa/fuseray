import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ChunkErrorBoundaryProps {
  children: ReactNode
  locale?: 'en' | 'id'
}

interface ChunkErrorBoundaryState {
  hasError: boolean
  isChunkError: boolean
}

function isDynamicImportError(error: Error): boolean {
  const msg = `${error.name} ${error.message}`.toLowerCase()
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('chunkloaderror') ||
    msg.includes('loading chunk') ||
    msg.includes('mime type')
  )
}

export class ChunkErrorBoundary extends Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  state: ChunkErrorBoundaryState = {
    hasError: false,
    isChunkError: false,
  }

  static getDerivedStateFromError(error: Error): ChunkErrorBoundaryState {
    return {
      hasError: true,
      isChunkError: isDynamicImportError(error),
    }
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    if (isDynamicImportError(error) && typeof window !== 'undefined') {
      const reloadKey = 'fuseray_chunk_reload_ts'
      const lastReload = Number(sessionStorage.getItem(reloadKey) ?? '0')
      const now = Date.now()
      // Auto-reload once per 30 seconds to recover cleanly from Vercel redeploy chunk mismatch
      if (now - lastReload > 30_000) {
        sessionStorage.setItem(reloadKey, String(now))
        window.setTimeout(() => {
          window.location.reload()
        }, 900)
      }
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }
    const isEn = this.props.locale === 'en'
    return (
      <div className="chunk-error-fallback" role="alert">
        <strong>
          {this.state.isChunkError
            ? isEn
              ? 'New FuseRay update available — reloading...'
              : 'Versi baru FuseRay tersedia — memuat ulang...'
            : isEn
              ? 'Something went wrong while opening this panel.'
              : 'Terjadi kendala saat membuka panel ini.'}
        </strong>
        <button
          type="button"
          className="settings-action-btn settings-action-primary"
          onClick={() => window.location.reload()}
        >
          {isEn ? 'Reload Now' : 'Muat Ulang'}
        </button>
      </div>
    )
  }
}
