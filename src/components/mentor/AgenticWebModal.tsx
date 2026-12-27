import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Globe, Sparkles, X } from 'lucide-react'
import type { Locale } from '../../types/circuit'

interface AgenticWebModalProps {
  open: boolean
  locale: Locale
  onClose: () => void
}

interface RuntimeBootModule {
  boot: (
    selector: string,
    options: { originUrl: string; sandboxWorkerUrl: string },
  ) => Promise<{
    engine: {
      mockLLM?: boolean
      publisherFundedLLM?: boolean
      byokKey?: string
      onActionConfirm?: (items: Array<{ action: string; origin: string }>) => Promise<boolean>
    }
  }>
}

export function AgenticWebModal({ open, locale, onClose }: AgenticWebModalProps) {
  const isEn = locale === 'en'
  const [statusText, setStatusText] = useState(
    isEn
      ? 'Booting Open Agentic Web runtime (Mozilla Otari ready)...'
      : 'Memuat runtime Open Agentic Web (siap Mozilla Otari)...',
  )
  const [bootError, setBootError] = useState<string | null>(null)
  const [hasBooted, setHasBooted] = useState(false)
  const bootStartedRef = useRef(false)

  useEffect(() => {
    if (!open || bootStartedRef.current) return
    bootStartedRef.current = true
    let cancelled = false

    // Inject official Open Agentic Web assistant stylesheet once
    if (!document.getElementById('fuseray-agentic-css')) {
      const link = document.createElement('link')
      link.id = 'fuseray-agentic-css'
      link.rel = 'stylesheet'
      link.href = '/agentic-assistant.css'
      document.head.appendChild(link)
    }

    const originUrl = `${window.location.origin}/`
    const runtimeUrl = `${originUrl}runtime/index.js`
    const sandboxWorkerUrl = `${originUrl}runtime/sandbox-worker.js`

    ;(import(/* @vite-ignore */ runtimeUrl) as Promise<RuntimeBootModule>)
      .then((mod) => mod.boot('#agent-app', { originUrl, sandboxWorkerUrl }))
      .then(({ engine }) => {
        if (cancelled) return
        setHasBooted(true)
        const defaultConfirm = engine.onActionConfirm
        engine.onActionConfirm = async (items) => {
          if (items.some((i) => i.action === 'clear_wires')) {
            return window.confirm(
              isEn
                ? 'Clear all wires on the FuseRay board? You can still undo with Ctrl+Z.'
                : 'Hapus semua kabel di papan FuseRay? Anda tetap bisa Undo dengan Ctrl+Z.',
            )
          }
          return defaultConfirm ? defaultConfirm(items) : true
        }

        const needsKey =
          !engine.mockLLM &&
          !engine.publisherFundedLLM &&
          (!engine.byokKey || engine.byokKey === 'demo')
        setStatusText(
          needsKey
            ? isEn
              ? 'Open Agentic Web runtime active — click ⚙ AI model settings below to connect Mozilla Otari (US/EU) or paste any API key.'
              : 'Runtime Open Agentic Web aktif — klik ⚙ AI model settings di bawah untuk menghubungkan Mozilla Otari (US/EU) atau API key Anda.'
            : isEn
              ? '3-Agent Open Agentic Web network connected live to the FuseRay board.'
              : 'Jaringan 3-Agent Open Agentic Web terhubung langsung ke papan FuseRay.',
        )
      })
      .catch((err: unknown) => {
        if (cancelled) return
        bootStartedRef.current = false
        const msg = err instanceof Error ? err.message : String(err)
        setBootError(msg)
        setStatusText(
          isEn
            ? 'Could not boot the Open Agentic Web runtime in this browser session.'
            : 'Runtime Open Agentic Web gagal dimuat pada sesi browser ini.',
        )
      })

    return () => {
      cancelled = true
    }
  }, [open, isEn])

  // Keep mounted once opened so visitor chat & Otari key state survive closing/reopening
  if (!open && !hasBooted) return null

  return (
    <div
      id="agentic-web-modal"
      className="modal-backdrop agentic-web-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agentic-web-title"
      style={{ display: open ? 'flex' : 'none' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="agentic-web-sheet">
        <header className="agentic-web-head">
          <div className="agentic-web-title-wrap">
            <span className="agentic-web-badge">
              <Globe size={13} />
              <span>Open Agentic Web · Mozilla Otari</span>
            </span>
            <h2 id="agentic-web-title">
              {isEn
                ? 'FuseRay Browser-Native 3-Agent Network'
                : 'Jaringan 3-Agent Open Agentic Web FuseRay'}
            </h2>
            <p id="assistant-status" className="agentic-web-status">
              {statusText}
            </p>
          </div>
          <button
            id="btn-close-agentic-web"
            type="button"
            className="hw-modal-close"
            onClick={onClose}
            aria-label={isEn ? 'Close Open Agentic Web panel' : 'Tutup panel Open Agentic Web'}
          >
            <X size={18} />
          </button>
        </header>

        <div className="agentic-web-spec-bar">
          <span className="agentic-spec-label">
            <Sparkles size={12} />
            <span>{isEn ? 'Public Spec Artifacts:' : 'Artifak Spek Publik:'}</span>
          </span>
          <a href="/agent-manifest.json" target="_blank" rel="noreferrer" className="agentic-spec-link">
            <span>agent-manifest.json</span>
            <ExternalLink size={11} />
          </a>
          <a href="/fuseray_mentor.network.json" target="_blank" rel="noreferrer" className="agentic-spec-link">
            <span>fuseray_mentor.network.json</span>
            <ExternalLink size={11} />
          </a>
          <a href="/.well-known/neuro-san.json" target="_blank" rel="noreferrer" className="agentic-spec-link">
            <span>.well-known/neuro-san.json</span>
            <ExternalLink size={11} />
          </a>
        </div>

        {bootError && (
          <div className="agentic-web-error" role="alert">
            {bootError}
          </div>
        )}

        <div className="agentic-web-runtime-body">
          <div id="agent-app" className="agentic-web-mount" />
        </div>
      </div>
    </div>
  )
}
