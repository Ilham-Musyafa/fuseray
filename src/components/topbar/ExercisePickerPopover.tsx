import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Box,
  Check,
  ChevronDown,
  Cpu,
  Gauge,
  GitBranch,
  Grid2x2,
  Layers,
  RotateCw,
  ShieldCheck,
  Sun,
  ToggleRight,
  type LucideIcon,
} from 'lucide-react'
import { EXERCISES } from '../../i18n/translations'
import type { ExerciseId, Locale, ModuleId } from '../../types/circuit'

interface ExercisePickerPopoverProps {
  locale: Locale
  activeExercise: ExerciseId
  completedExercises: ExerciseId[]
  ariaLabel: string
  comingSoonLabel: string
  onSelect: (exerciseId: ExerciseId, moduleId: ModuleId) => void
}

const EXERCISE_META: Record<
  ExerciseId,
  { icon: LucideIcon; subEn: string; subId: string }
> = {
  'lighting-single': {
    icon: ToggleRight,
    subEn: 'Switch, lamp & wall socket',
    subId: '1 saklar, lampu & stop kontak',
  },
  'lighting-series': {
    icon: Grid2x2,
    subEn: 'Two lamps controlled separately',
    subId: '2 lampu dalam 1 saklar seri',
  },
  'lighting-hotel': {
    icon: ArrowLeftRight,
    subEn: 'Staircase 2-point control',
    subId: 'Saklar tukar 2 titik tangga',
  },
  'lighting-intermediate': {
    icon: GitBranch,
    subEn: 'Intermediate 3-point control',
    subId: 'Saklar silang 3+ titik',
  },
  'lighting-dual-group': {
    icon: Layers,
    subEn: 'Split 6A lighting & 10A socket',
    subId: 'Pisah grup lampu & stop kontak',
  },
  'lighting-sandbox': {
    icon: Box,
    subEn: 'Freeform custom panel build (54 parts)',
    subId: 'Rakit bebas dari katalog 54 alat',
  },
  'lighting-elcb': {
    icon: ShieldCheck,
    subEn: '30mA residual shock protection',
    subId: 'Pengaman anti-setrum 30mA',
  },
  'lighting-ldr': {
    icon: Sun,
    subEn: 'Auto garden light photoswitch',
    subId: 'Lampu taman otomatis sensor cahaya',
  },
  'motor-phb-3p': {
    icon: Layers,
    subEn: 'Balanced R–S–T distribution',
    subId: 'Pembagian beban seimbang R-S-T',
  },
  'motor-dol': {
    icon: Gauge,
    subEn: 'Direct-on-line contactor starter',
    subId: 'Kontaktor pengunci & TOR 400V',
  },
  'motor-fwd-rev': {
    icon: RotateCw,
    subEn: '400V interlocked direction',
    subId: 'Putar balik dengan interlock',
  },
}

export function ExercisePickerPopover({
  locale,
  activeExercise,
  completedExercises,
  ariaLabel,
  comingSoonLabel,
  onSelect,
}: ExercisePickerPopoverProps) {
  const isEn = locale === 'en'
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const currentMeta = useMemo(
    () => EXERCISES.find((ex) => ex.id === activeExercise) ?? EXERCISES[0],
    [activeExercise],
  )

  const [activeTab, setActiveTab] = useState<ModuleId>(currentMeta.moduleId)

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const lightingExercises = useMemo(
    () => EXERCISES.filter((ex) => ex.moduleId === 'lighting'),
    [],
  )
  const motorExercises = useMemo(
    () => EXERCISES.filter((ex) => ex.moduleId === 'motor3p'),
    [],
  )

  const shownExercises = activeTab === 'lighting' ? lightingExercises : motorExercises
  const completedCount = completedExercises.length
  const totalCount = EXERCISES.length
  const progressPct = Math.round((completedCount / Math.max(1, totalCount)) * 100)
  const TriggerIcon = EXERCISE_META[currentMeta.id]?.icon ?? Cpu

  return (
    <div ref={containerRef} className="ex-picker-wrap">
      <button
        id="exercise-selector"
        type="button"
        className={`ex-picker-trigger ${open ? 'is-open' : ''}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="exercise-picker-popover"
        onClick={() => {
          if (!open) setActiveTab(currentMeta.moduleId)
          setOpen((v) => !v)
        }}
      >
        <span className="ex-picker-trigger-icon" aria-hidden="true">
          <TriggerIcon size={14} />
        </span>
        <span className="ex-picker-trigger-text">
          {currentMeta.moduleId === 'lighting'
            ? `Level ${currentMeta.level} · `
            : isEn
              ? '3-Phase · '
              : '3-Fasa · '}
          {isEn ? currentMeta.titleEn : currentMeta.titleId}
        </span>
        <ChevronDown
          size={14}
          className={`ex-picker-chevron ${open ? 'is-rotated' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="exercise-picker-popover"
          className="ex-picker-popover"
          role="dialog"
          aria-label={ariaLabel}
        >
          {/* Segmented Pill Tabs */}
          <div className="ex-picker-tabs" role="tablist">
            <button
              id="ex-tab-lighting"
              type="button"
              role="tab"
              aria-selected={activeTab === 'lighting'}
              className={`ex-picker-tab ${activeTab === 'lighting' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('lighting')}
            >
              <span>
                {isEn
                  ? `Lighting (${lightingExercises.length})`
                  : `Penerangan (${lightingExercises.length})`}
              </span>
              {activeTab === 'lighting' && (
                <span className="ex-picker-tab-dot" aria-hidden="true" />
              )}
            </button>
            <button
              id="ex-tab-motor3p"
              type="button"
              role="tab"
              aria-selected={activeTab === 'motor3p'}
              className={`ex-picker-tab ${activeTab === 'motor3p' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('motor3p')}
            >
              <span>
                {isEn
                  ? `3-Phase (${motorExercises.length})`
                  : `3-Fasa (${motorExercises.length})`}
              </span>
              {activeTab === 'motor3p' && (
                <span className="ex-picker-tab-dot is-purple" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Spacious Lesson Rows */}
          <ul className="ex-picker-list" role="listbox">
            {shownExercises.map((ex) => {
              const meta = EXERCISE_META[ex.id]
              const Icon = meta?.icon ?? ToggleRight
              const isSelected = ex.id === activeExercise
              const isDone = completedExercises.includes(ex.id)
              return (
                <li key={ex.id} role="option" aria-selected={isSelected}>
                  <button
                    id={`ex-option-${ex.id}`}
                    type="button"
                    disabled={!ex.ready}
                    className={`ex-picker-row ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      if (!ex.ready) return
                      onSelect(ex.id, ex.moduleId)
                      setOpen(false)
                    }}
                  >
                    <span
                      className={`ex-picker-row-icon ${isSelected ? 'is-selected' : ''}`}
                      aria-hidden="true"
                    >
                      <Icon size={16} />
                    </span>
                    <span className="ex-picker-row-copy">
                      <strong>
                        {isEn ? ex.titleEn : ex.titleId}
                        {!ex.ready ? ` (${comingSoonLabel})` : ''}
                      </strong>
                      <span>{isEn ? meta?.subEn : meta?.subId}</span>
                    </span>
                    <span
                      className={`ex-picker-row-check ${
                        isDone ? 'is-done' : isSelected ? 'is-active' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {(isDone || isSelected) && <Check size={12} strokeWidth={2.8} />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          {/* Subtle Completion Progress Footer */}
          <div className="ex-picker-foot">
            <span>
              {completedCount} / {totalCount} {isEn ? 'completed' : 'selesai'}
            </span>
            <div className="ex-picker-progress-track" aria-hidden="true">
              <div
                className="ex-picker-progress-fill"
                style={{ inlineSize: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
