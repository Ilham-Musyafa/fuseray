import { useEffect, useRef, useState } from 'react'
import { Code2, ExternalLink, Globe, Sparkles, X } from 'lucide-react'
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
  const [needsApiKey, setNeedsApiKey] = useState(true)
  const [statusText, setStatusText] = useState(
    isEn
      ? 'Booting Open Agentic Web runtime (Mozilla Otari ready)...'
      : 'Memuat runtime Jaringan 3-Agent FuseRay (siap Mozilla Otari)...',
  )
  const [bootError, setBootError] = useState<string | null>(null)
  const [hasBooted, setHasBooted] = useState(false)
  const bootStartedRef = useRef(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (bootStartedRef.current) return
    bootStartedRef.current = true
    let cancelled = false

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
        setNeedsApiKey(needsKey)
        setStatusText(
          needsKey
            ? isEn
              ? '1. Open AI model settings below to connect Mozilla Otari or paste an API key · 2. Start chatting with the 3-Agent network.'
              : '1. Buka Pengaturan Model di bawah untuk hubungkan Mozilla Otari / Kunci API · 2. Mulai chat dengan Jaringan 3-Agent.'
            : isEn
              ? 'Connected live to the FuseRay board.'
              : 'Terhubung langsung ke papan FuseRay.',
        )

        window.dispatchEvent(
          new CustomEvent('fuseray-oaw-ready', {
            detail: { hasKey: !needsKey },
          }),
        )

        // Prevent the embedded runtime's settings drawer from squishing the intro & chat box on open
        window.setTimeout(() => {
          const mount = document.getElementById('agent-app')
          if (!mount) return
          const openDetails = mount.querySelectorAll('details[open]')
          openDetails.forEach((el) => {
            el.removeAttribute('open')
          })
        }, 120)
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
  }, [isEn])

  const sendQuickPromptToRuntime = (promptText: string) => {
    const mount = document.getElementById('agent-app')
    if (!mount) return
    const input = mount.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      'input[type="text"], textarea',
    )
    if (!input) return
    const proto =
      input instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    setter?.call(input, promptText)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.focus()
  }

  const quickPrompts = isEn
    ? [
        'Check panel safety right now',
        'Simulate a short circuit & explain',
        'Help me wire Level 1 step by step',
      ]
    : [
        'Cek keamanan panel sekarang',
        'Simulasikan korsleting & jelaskan',
        'Bantu rangkai Level 1',
      ]

  void hasBooted

  return (
    <div
      id="agentic-web-modal"
      className="modal-backdrop agentic-web-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agentic-web-title"
      aria-hidden={!open}
      style={{ display: open ? 'flex' : 'none' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="agentic-web-sheet">
        <header className="agentic-web-head">
          <div className="agentic-web-title-wrap">
            <div className="agentic-web-head-row">
              <span className="agentic-web-badge">
                <Globe size={13} />
                <span>Open Agentic Web</span>
              </span>
              <span
                className={
                  needsApiKey
                    ? 'agentic-conn-pill agentic-conn-warn'
                    : 'agentic-conn-pill agentic-conn-ok'
                }
              >
                {needsApiKey
                  ? isEn
                    ? 'API Key Needed'
                    : 'Butuh Kunci API'
                  : isEn
                    ? 'Connected'
                    : 'Terhubung'}
              </span>
            </div>
            <h2 id="agentic-web-title">
              {isEn
                ? 'FuseRay 3-Agent Network'
                : 'Jaringan 3-Agent FuseRay'}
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
            aria-label={isEn ? 'Close 3-Agent Network panel' : 'Tutup panel Jaringan 3-Agent'}
          >
            <X size={18} />
          </button>
        </header>

        <div className="agentic-quick-prompts" aria-label={isEn ? 'Quick prompts' : 'Contoh perintah'}>
          <span className="agentic-quick-label">
            <Sparkles size={12} />
            <span>{isEn ? 'Try asking:' : 'Coba tanyakan:'}</span>
          </span>
          <div className="agentic-quick-chips">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="agentic-quick-chip"
                onClick={() => sendQuickPromptToRuntime(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {bootError && (
          <div className="agentic-web-error" role="alert">
            {bootError}
          </div>
        )}

        <div className="agentic-web-runtime-body">
          <div id="agent-app" className="agentic-web-mount" />
        </div>

        {/* Collapsible Developer & Hackathon Judge Spec Artifacts Footer */}
        <details className="agentic-dev-footer">
          <summary className="agentic-dev-summary">
            <Code2 size={13} />
            <span>
              {isEn
                ? 'Technical Specs & Public Manifests (For Judges / Developers)'
                : 'Spesifikasi Teknis & Manifest (Untuk Juri / Developer)'}
            </span>
          </summary>
          <div className="agentic-web-spec-bar">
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
        </details>
      </div>
    </div>
  )
}
