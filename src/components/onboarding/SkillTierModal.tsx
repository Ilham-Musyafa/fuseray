import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Bot,
  Cable,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  LayoutGrid,
  Power,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import type { Locale, SkillTier } from '../../types/circuit'

interface SkillTierModalProps {
  open: boolean
  locale: Locale
  currentTier: SkillTier
  onSelect: (choice: SkillTier | 'skip') => void
}

interface TourStep {
  id: string
  selector: string
  fallbackSelector?: string
  icon: 'wire' | 'power' | 'catalog' | 'tools' | 'mentor'
  titleEn: string
  titleId: string
  descEn: string
  descId: string
  tipEn: string
  tipId: string
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'wire',
    selector: '.floating-dock .wire-pill',
    fallbackSelector: '.floating-dock',
    icon: 'wire',
    titleEn: 'Pick a Wire & Connect Pins',
    titleId: 'Pilih Kabel & Sambung Pin',
    descEn:
      'Choose Phase (Red), Neutral (Blue), or Ground (Green-Yellow), then click any two brass terminals to connect them.',
    descId:
      'Pilih Fasa (Merah), Netral (Biru), atau Ground (Kuning-Hijau), lalu klik 2 terminal kuningan untuk memasang kabel.',
    tipEn: 'Tip: Press Delete to remove a selected wire.',
    tipId: 'Tips: Tekan Delete untuk menghapus kabel yang dipilih.',
  },
  {
    id: 'power',
    selector: '#mcb-main-toggle',
    icon: 'power',
    titleEn: 'Start Live Simulation',
    titleId: 'Nyalakan Simulasi Live',
    descEn:
      'Turn power ON here to test lamps, switches, and MCB short-circuit protection in real time.',
    descId:
      'Nyalakan listrik di sini untuk menguji lampu, saklar, dan proteksi MCB secara real-time.',
    tipEn: 'Safety: Keep power OFF while wiring.',
    tipId: 'Aman: Matikan listrik saat merangkai kabel.',
  },
  {
    id: 'catalog',
    selector: '#btn-toolbar-catalog',
    fallbackSelector: '#btn-open-catalog',
    icon: 'catalog',
    titleEn: '54 Real-World Components',
    titleId: 'Katalog 54 Alat Listrik',
    descEn:
      'Add realistic switches, lamps (with Watt picker), sockets, sensors, timers, and breakers straight to your board.',
    descId:
      'Tambahkan saklar, lampu (dengan pilihan Watt), stop kontak, sensor, timer, dan MCB langsung ke papan.',
    tipEn: 'Tip: Use Move Mode to arrange parts neatly.',
    tipId: 'Tips: Gunakan Mode Geser untuk merapikan posisi alat.',
  },
  {
    id: 'tools',
    selector: '#btn-rail-testpen',
    fallbackSelector: '#btn-hud-testpen',
    icon: 'tools',
    titleEn: 'Testpen, Multimeter & 3D View',
    titleId: 'Tespen, Multimeter & Tampilan 3D',
    descEn:
      'Probe live 230V voltage with Testpen or Multimeter, or switch to Night Room & 3D View.',
    descId:
      'Cek tegangan 230V pakai Tespen atau Multimeter, atau aktifkan Mode Malam & Tampilan 3D.',
    tipEn: 'Tip: Hover or click any terminal in Testpen mode.',
    tipId: 'Tips: Arahkan & klik terminal saat mode Tespen aktif.',
  },
  {
    id: 'mentor',
    selector: '.floating-mentor',
    fallbackSelector: '#mobile-tab-mentor',
    icon: 'mentor',
    titleEn: 'Your 3-Agent AI Mentor',
    titleId: 'Mentor AI Anda',
    descEn:
      'Automatically checks PUIL/IEC safety, highlights wiring faults on the board, and guides you step-by-step.',
    descId:
      'Otomatis mengecek keamanan listrik, menyorot kesalahan di papan, dan membimbing Anda bertahap.',
    tipEn: 'Works 100% offline — plus Open Agentic Web ready!',
    tipId: '100% jalan offline — dan mendukung Open Agentic Web!',
  },
]

interface HighlightRect {
  top: number
  left: number
  width: number
  height: number
  borderRadius: number
}

function measureTarget(step: TourStep): HighlightRect | null {
  const el =
    (document.querySelector(step.selector) as HTMLElement | null) ??
    (step.fallbackSelector
      ? (document.querySelector(step.fallbackSelector) as HTMLElement | null)
      : null)
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return null
  const pad = 5
  const computedRadius = parseFloat(window.getComputedStyle(el).borderRadius) || 12
  const left = Math.max(4, Math.round(r.left - pad))
  const top = Math.max(4, Math.round(r.top - pad))
  const width = Math.min(window.innerWidth - left - 4, Math.round(r.width + pad * 2))
  const height = Math.min(window.innerHeight - top - 4, Math.round(r.height + pad * 2))
  return {
    top,
    left,
    width,
    height,
    borderRadius: Math.min(Math.round(height / 2), Math.round(computedRadius + pad)),
  }
}

function TourStepIcon({ kind }: { kind: TourStep['icon'] }) {
  if (kind === 'wire') return <Cable size={16} />
  if (kind === 'power') return <Power size={16} />
  if (kind === 'catalog') return <LayoutGrid size={16} />
  if (kind === 'tools') return <Compass size={16} />
  return <Bot size={16} />
}

export function SkillTierModal({
  open,
  locale,
  currentTier,
  onSelect,
}: SkillTierModalProps) {
  const [phase, setPhase] = useState<'welcome' | 'tour'>('welcome')
  const [selectedTier, setSelectedTier] = useState<SkillTier>(currentTier)
  const [stepIndex, setStepIndex] = useState(0)
  const [targetRect, setTargetRect] = useState<HighlightRect | null>(null)
  const [measuredCardH, setMeasuredCardH] = useState(320)
  const tooltipRef = useRef<HTMLDivElement | null>(null)

  const isEn = locale === 'en'
  const currentStep = TOUR_STEPS[stepIndex]

  const refreshRect = useCallback(() => {
    if (!open || phase !== 'tour') return
    const step = TOUR_STEPS[stepIndex]
    const rect = measureTarget(step)
    setTargetRect(rect)
  }, [open, phase, stepIndex])

  useEffect(() => {
    if (!open || phase !== 'tour') return
    const raf = window.requestAnimationFrame(refreshRect)
    window.addEventListener('resize', refreshRect)
    window.addEventListener('scroll', refreshRect, true)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', refreshRect)
      window.removeEventListener('scroll', refreshRect, true)
    }
  }, [open, phase, stepIndex, refreshRect])

  useLayoutEffect(() => {
    if (!open || phase !== 'tour') return
    const el = tooltipRef.current
    if (!el) return
    const h = Math.ceil(el.getBoundingClientRect().height)
    if (h > 0 && Math.abs(h - measuredCardH) > 2) {
      setMeasuredCardH(h)
    }
  }, [open, phase, stepIndex, locale, measuredCardH])

  const finishWithTier = useCallback(() => {
    setPhase('welcome')
    setStepIndex(0)
    onSelect(selectedTier)
  }, [onSelect, selectedTier])

  const skipAll = useCallback(() => {
    setPhase('welcome')
    setStepIndex(0)
    onSelect('skip')
  }, [onSelect])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        skipAll()
      } else if (phase === 'tour' && e.key === 'ArrowRight') {
        e.preventDefault()
        if (stepIndex < TOUR_STEPS.length - 1) {
          setStepIndex((i) => i + 1)
        } else {
          finishWithTier()
        }
      } else if (phase === 'tour' && e.key === 'ArrowLeft') {
        e.preventDefault()
        if (stepIndex > 0) setStepIndex((i) => i - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, phase, stepIndex, skipAll, finishWithTier])

  if (!open) return null

  /* ── PHASE 2: INTERACTIVE LIVE SPOTLIGHT TOUR ── */
  if (phase === 'tour') {
    const isLast = stepIndex === TOUR_STEPS.length - 1
    const cardW = Math.min(410, window.innerWidth - 24)
    const cardH = Math.max(measuredCardH, 290)
    const gap = 20

    let cardStyle: React.CSSProperties = {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    }

    if (targetRect) {
      const spaceBelow = window.innerHeight - (targetRect.top + targetRect.height)
      const spaceAbove = targetRect.top
      const spaceLeft = targetRect.left
      const spaceRight = window.innerWidth - (targetRect.left + targetRect.width)

      if (targetRect.height > window.innerHeight * 0.45 && spaceLeft >= cardW + 24) {
        cardStyle = {
          top: Math.max(16, Math.min(window.innerHeight - cardH - 16, targetRect.top + 48)),
          left: Math.max(12, targetRect.left - cardW - gap),
        }
      } else if (spaceBelow >= cardH + gap + 8) {
        cardStyle = {
          top: targetRect.top + targetRect.height + gap,
          left: Math.max(
            12,
            Math.min(
              window.innerWidth - cardW - 12,
              targetRect.left + targetRect.width / 2 - cardW / 2,
            ),
          ),
        }
      } else if (spaceAbove >= cardH + gap + 8) {
        cardStyle = {
          top: Math.max(12, targetRect.top - cardH - gap),
          left: Math.max(
            12,
            Math.min(
              window.innerWidth - cardW - 12,
              targetRect.left + targetRect.width / 2 - cardW / 2,
            ),
          ),
        }
      } else if (spaceRight >= cardW + gap + 8) {
        cardStyle = {
          top: Math.max(16, targetRect.top),
          left: targetRect.left + targetRect.width + gap,
        }
      }
    }

    return (
      <div
        id="tour-spotlight-layer"
        className="tour-spotlight-layer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
      >
        {/* Backdrop click skips cleanly */}
        <div className="tour-click-catcher" onClick={skipAll} />

        {/* Glowing cutout framing the real target button with symmetrical padding */}
        {targetRect ? (
          <div
            className="tour-spotlight-box"
            style={{
              top: `${targetRect.top}px`,
              left: `${targetRect.left}px`,
              width: `${targetRect.width}px`,
              height: `${targetRect.height}px`,
              borderRadius: `${targetRect.borderRadius}px`,
            }}
          />
        ) : (
          <div className="tour-dim-fallback" />
        )}

        {/* Crisp floating tooltip card */}
        <div
          ref={tooltipRef}
          id="tour-tooltip-card"
          className="tour-tooltip-card"
          style={{ width: `${cardW}px`, ...cardStyle }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="tour-tooltip-head">
            <span className="tour-step-pill">
              <TourStepIcon kind={currentStep.icon} />
              <span>
                {isEn
                  ? `Step ${stepIndex + 1} of ${TOUR_STEPS.length}`
                  : `Langkah ${stepIndex + 1} dari ${TOUR_STEPS.length}`}
              </span>
            </span>
            <button
              id="btn-tour-skip"
              type="button"
              className="tour-skip-link"
              onClick={skipAll}
            >
              {isEn ? 'Skip' : 'Lewati'}
            </button>
          </div>

          <h3 id="tour-step-title" className="tour-tooltip-title">
            {isEn ? currentStep.titleEn : currentStep.titleId}
          </h3>
          <p className="tour-tooltip-desc">
            {isEn ? currentStep.descEn : currentStep.descId}
          </p>
          <div className="tour-tooltip-tip">
            💡{' '}
            {currentStep.id === 'wire' &&
            typeof window !== 'undefined' &&
            (window.innerWidth <= 640 ||
              window.matchMedia?.('(pointer: coarse)').matches)
              ? isEn
                ? 'Tip: Tap any wire then tap Delete to remove it.'
                : 'Tips: Ketuk kabel lalu pilih Hapus untuk melepasnya.'
              : isEn
                ? currentStep.tipEn
                : currentStep.tipId}
          </div>

          <div className="tour-tooltip-foot">
            <div className="tour-dots" aria-hidden="true">
              {TOUR_STEPS.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  className={idx === stepIndex ? 'tour-dot tour-dot-active' : 'tour-dot'}
                  onClick={() => setStepIndex(idx)}
                  aria-label={`Step ${idx + 1}`}
                />
              ))}
            </div>
            <div className="tour-nav-btns">
              {stepIndex > 0 && (
                <button
                  id="btn-tour-prev"
                  type="button"
                  className="tour-btn-secondary"
                  onClick={() => setStepIndex((i) => i - 1)}
                >
                  <ChevronLeft size={15} />
                  <span>{isEn ? 'Back' : 'Kembali'}</span>
                </button>
              )}
              <button
                id="btn-tour-next"
                type="button"
                className="tour-btn-primary"
                onClick={() => {
                  if (isLast) {
                    finishWithTier()
                  } else {
                    setStepIndex((i) => i + 1)
                  }
                }}
              >
                <span>
                  {isLast
                    ? isEn
                      ? 'Start Wiring'
                      : 'Mulai Rakit'
                    : isEn
                      ? 'Next'
                      : 'Lanjut'}
                </span>
                {isLast ? <Check size={15} /> : <ChevronRight size={15} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ── PHASE 1: CLEAN, BREATHABLE WELCOME CARD ── */
  const tiers: Array<{
    id: SkillTier
    btnId: string
    icon: React.ReactNode
    titleEn: string
    titleId: string
    subEn: string
    subId: string
  }> = [
    {
      id: 'beginner',
      btnId: 'btn-tier-beginner',
      icon: <Sparkles size={17} />,
      titleEn: 'Beginner',
      titleId: 'Pemula',
      subEn: 'Step-by-step guided wiring',
      subId: 'Panduan langkah demi langkah',
    },
    {
      id: 'student',
      btnId: 'btn-tier-student',
      icon: <GraduationCap size={17} />,
      titleEn: 'Student',
      titleId: 'Menengah',
      subEn: 'Standard PUIL & IEC lab',
      subId: 'Praktikum instalasi PUIL',
    },
    {
      id: 'technician',
      btnId: 'btn-tier-technician',
      icon: <Wrench size={17} />,
      titleEn: 'Pro / Tech',
      titleId: 'Teknisi Pro',
      subEn: 'Full meters & 3-phase control',
      subId: 'Alat ukur & motor 3-fasa',
    },
  ]

  return (
    <div
      id="skill-tier-modal"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-tier-title"
      onClick={skipAll}
    >
      <div
        className="welcome-clean-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="welcome-clean-top">
          <div className="welcome-clean-brand">
            <span className="welcome-logo-badge" aria-hidden="true">
              <Zap size={20} strokeWidth={2.4} />
            </span>
            <div>
              <h2 id="skill-tier-title" className="welcome-clean-title">
                {isEn ? 'Welcome to FuseRay' : 'Selamat Datang di FuseRay'}
              </h2>
              <p className="welcome-clean-sub">
                {isEn
                  ? 'Practice real electrical wiring safely — zero shock risk.'
                  : 'Latihan merangkai listrik secara aman — tanpa risiko kesetrum.'}
              </p>
            </div>
          </div>
          <button
            id="btn-skip-onboarding"
            type="button"
            className="skill-skip-btn"
            onClick={skipAll}
            aria-label={isEn ? 'Skip welcome' : 'Lewati pengenalan'}
          >
            <span>{isEn ? 'Skip' : 'Lewati'}</span>
            <X size={14} />
          </button>
        </div>

        <div className="welcome-level-label">
          {isEn ? 'Choose your level' : 'Pilih tingkat pengalaman Anda'}
        </div>

        <div className="welcome-tier-row" role="radiogroup" aria-label="Experience level">
          {tiers.map((tier) => {
            const active = selectedTier === tier.id
            return (
              <button
                key={tier.id}
                id={tier.btnId}
                type="button"
                role="radio"
                aria-checked={active}
                className={
                  active
                    ? 'welcome-tier-pill welcome-tier-pill-active'
                    : 'welcome-tier-pill'
                }
                onClick={() => setSelectedTier(tier.id)}
              >
                <span className="welcome-tier-icon">{tier.icon}</span>
                <strong>{isEn ? tier.titleEn : tier.titleId}</strong>
                <span>{isEn ? tier.subEn : tier.subId}</span>
              </button>
            )
          })}
        </div>

        <div className="welcome-clean-actions">
          <button
            id="btn-welcome-start-now"
            type="button"
            className="welcome-btn-secondary"
            onClick={finishWithTier}
          >
            {isEn ? 'Start Immediately' : 'Langsung Mulai'}
          </button>
          <button
            id="btn-start-tour"
            type="button"
            className="welcome-btn-primary"
            onClick={() => {
              setStepIndex(0)
              setPhase('tour')
            }}
          >
            <span>{isEn ? 'Quick Tour (5 Steps)' : 'Tur Fitur (5 Langkah)'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
