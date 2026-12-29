import { useEffect, useState } from 'react'
import {
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  Contrast,
  Copy,
  Download,
  FolderOpen,
  Globe,
  GraduationCap,
  Info,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  X,
  Zap,
} from 'lucide-react'
import {
  MARKET_WIRE_COLORS,
  REGIONAL_STANDARD_LIST,
  REGIONAL_STANDARDS,
  type RegionalStandardId,
} from '../../data/regionalStandards'
import { DEFAULT_WIRE_COLORS, useLabStore } from '../../store/useLabStore'
import type { SkillTier, WireType } from '../../types/circuit'

export type SettingsTabId = 'general' | 'standards' | 'appearance' | 'ai' | 'data'
type SettingsPageId = 'root' | SettingsTabId | 'licenses'

interface SettingsModalProps {
  open: boolean
  onClose: () => void
  onOpenAgenticWeb: () => void
  onOpenSaveModal: () => void
  onExportJson: () => void
  onImportJson: () => void
  savedProjectsCount?: number
  initialTab?: SettingsTabId
}

export function SettingsModal({
  open,
  onClose,
  onOpenAgenticWeb,
  onOpenSaveModal,
  onExportJson,
  onImportJson,
  savedProjectsCount = 0,
  initialTab,
}: SettingsModalProps) {
  const {
    locale,
    theme,
    regionalStandard,
    skillTier,
    soundEnabled,
    selectedWireType,
    wireColorOverrides,
    wireRoutingStyle,
    completedExercises,
    activeExercise,
    wires,
    setLocale,
    toggleTheme,
    setRegionalStandard,
    selectSkillTier,
    setShowOnboarding,
    toggleSound,
    setWireColor,
    resetWireColors,
    setWireRoutingStyle,
  } = useLabStore()

  const [page, setPage] = useState<SettingsPageId>(initialTab ?? 'root')
  const [colorTargetWire, setColorTargetWire] = useState<WireType>(selectedWireType)
  const [copiedDebug, setCopiedDebug] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (page !== 'root') {
          setPage('root')
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, page, onClose])

  if (!open) return null

  const isEn = locale === 'en'
  const activeStd = REGIONAL_STANDARDS[regionalStandard]

  const tiers: Array<{
    id: SkillTier
    labelEn: string
    labelId: string
    descEn: string
    descId: string
  }> = [
    {
      id: 'beginner',
      labelEn: 'Beginner',
      labelId: 'Pemula',
      descEn: 'Plain-language hints & step-by-step guidance',
      descId: 'Istilah ramah awam & panduan bertahap',
    },
    {
      id: 'student',
      labelEn: 'Intermediate',
      labelId: 'Menengah',
      descEn: 'Balanced electrical terms & safety checks',
      descId: 'Seimbang antara teori instalasi & cek keamanan',
    },
    {
      id: 'technician',
      labelEn: 'Pro Technician',
      labelId: 'Teknisi Pro',
      descEn: 'Compact IEC/PUIL telemetry & fast workbench',
      descId: 'Telemetri IEC/PUIL ringkas & kanvas cepat',
    },
  ]

  const activeTierObj = tiers.find((t) => t.id === skillTier) ?? tiers[0]

  const wireTypeOptions: Array<{ id: WireType; labelEn: string; labelId: string }> = [
    { id: 'L1', labelEn: 'Phase (L1)', labelId: 'Fasa (L1)' },
    { id: 'N', labelEn: 'Neutral (N)', labelId: 'Netral (N)' },
    { id: 'PE', labelEn: 'Ground (PE)', labelId: 'Ground (PE)' },
  ]

  const pageTitle = (() => {
    switch (page) {
      case 'general':
        return isEn ? 'Language & Learning' : 'Bahasa & Belajar'
      case 'standards':
        return isEn ? 'Electrical Standards' : 'Standar Listrik'
      case 'appearance':
        return isEn ? 'Appearance & Wires' : 'Tampilan & Kabel'
      case 'ai':
        return isEn ? 'AI & Agent Network' : 'AI & Jaringan Agen'
      case 'data':
        return isEn ? 'Projects & Data' : 'Proyek & Data'
      case 'licenses':
        return isEn ? 'Standards & Licenses' : 'Standar & Lisensi'
      default:
        return isEn ? 'Settings' : 'Pengaturan'
    }
  })()

  const handleCopyDebug = async () => {
    const info = [
      `FuseRay v2026.12.28`,
      `Locale: ${locale} | Theme: ${theme} | Tier: ${skillTier}`,
      `Standard: ${activeStd.shortLabel} (${activeStd.voltage}V ${activeStd.frequencyHz})`,
      `Exercise: ${activeExercise} | Wires: ${wires.length} | Completed: ${completedExercises.length}/11`,
    ].join('\n')
    try {
      await navigator.clipboard.writeText(info)
      setCopiedDebug(true)
      window.setTimeout(() => setCopiedDebug(false), 2000)
    } catch {
      // Fallback ignored in restricted clipboard environments
    }
  }

  return (
    <div
      id="settings-modal-backdrop"
      className="agy-settings-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="agy-settings-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="agy-desktop-layout">
          {/* Desktop Left Navigation Rail (hidden on mobile < 769px) */}
          <aside className="agy-desktop-sidebar" aria-label={isEn ? 'Settings navigation' : 'Navigasi pengaturan'}>
            <div className="agy-desktop-brand">
              <span className="agy-avatar-ring agy-avatar-ring-sm" aria-hidden="true">
                <span className="agy-avatar-inner">
                  <Zap size={17} strokeWidth={2.2} />
                </span>
              </span>
              <span className="agy-profile-meta">
                <strong className="agy-desktop-brand-title">
                  {isEn ? 'Settings' : 'Pengaturan'}
                </strong>
                <span className="agy-profile-sub">
                  {isEn ? activeTierObj.labelEn : activeTierObj.labelId} · {completedExercises.length}/11
                </span>
              </span>
            </div>

            <nav className="agy-desktop-nav">
              {[
                { id: 'root' as SettingsPageId, labelEn: 'Overview', labelId: 'Ringkasan', icon: Info },
                { id: 'general' as SettingsPageId, labelEn: 'Language & learning', labelId: 'Bahasa & belajar', icon: Globe },
                { id: 'standards' as SettingsPageId, labelEn: 'Electrical standards', labelId: 'Standar listrik', icon: ShieldCheck },
                { id: 'appearance' as SettingsPageId, labelEn: 'Appearance & wires', labelId: 'Tampilan & kabel', icon: Contrast },
                { id: 'ai' as SettingsPageId, labelEn: 'AI & agent network', labelId: 'AI & jaringan agen', icon: Bot },
                { id: 'data' as SettingsPageId, labelEn: 'Projects & data', labelId: 'Proyek & data', icon: FolderOpen },
                { id: 'licenses' as SettingsPageId, labelEn: 'Standards & credits', labelId: 'Standar & lisensi', icon: Sparkles },
              ].map((item) => {
                const Icon = item.icon
                const isActive = page === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    className={`agy-desktop-nav-item ${isActive ? 'is-active' : ''}`}
                    onClick={() => setPage(item.id)}
                  >
                    <Icon size={17} strokeWidth={1.9} />
                    <span>{isEn ? item.labelEn : item.labelId}</span>
                  </button>
                )
              })}
            </nav>

            <div className="agy-desktop-sidebar-foot">
              <span className="agy-mono-val">v2026.12.28</span>
            </div>
          </aside>

          <div className="agy-desktop-main">
            {/* Antigravity Centered Header with Circular Back & Close Buttons */}
            <header className="agy-settings-header">
              <div className="agy-header-slot">
                {page !== 'root' && (
                  <button
                    id="btn-settings-back"
                    type="button"
                    className="agy-circle-btn agy-mobile-back-btn"
                    onClick={() => setPage('root')}
                    aria-label={isEn ? 'Back to settings' : 'Kembali ke pengaturan'}
                  >
                    <ChevronLeft size={19} strokeWidth={2} />
                  </button>
                )}
              </div>
              <h2 id="settings-modal-title" className="agy-settings-title">
                {pageTitle}
              </h2>
              <div className="agy-header-slot agy-header-slot-end">
                <button
                  id="btn-close-settings"
                  type="button"
                  className="agy-circle-btn"
                  onClick={onClose}
                  aria-label={isEn ? 'Close settings' : 'Tutup pengaturan'}
                >
                  <X size={18} strokeWidth={2} />
                </button>
              </div>
            </header>

            <div className="agy-settings-scroll">
              {/* ==============================================================
                  ROOT VIEW — Grouped Rounded Cards matching Antigravity App UI
                 ============================================================== */}
              {page === 'root' && (
                <div className="agy-settings-stack agy-root-grid">
              {/* Profile / Learning Mode Hero Card */}
              <div className="agy-group-card">
                <button
                  id="settings-row-profile"
                  type="button"
                  className="agy-row agy-profile-row"
                  onClick={() => setPage('general')}
                >
                  <span className="agy-avatar-ring" aria-hidden="true">
                    <span className="agy-avatar-inner">
                      <Zap size={20} strokeWidth={2.2} />
                    </span>
                  </span>
                  <span className="agy-profile-meta">
                    <strong className="agy-profile-name">
                      {isEn ? activeTierObj.labelEn : activeTierObj.labelId}
                    </strong>
                    <span className="agy-profile-sub">
                      {isEn
                        ? `${completedExercises.length}/11 modules completed`
                        : `${completedExercises.length}/11 modul selesai`}
                    </span>
                  </span>
                  <ChevronRight size={17} className="agy-chevron" aria-hidden="true" />
                </button>
              </div>

              {/* Electrical Standard + Full-width Pill CTA (like Plan card) */}
              <div className="agy-group-card agy-plan-card">
                <div className="agy-row agy-row-static">
                  <span className="agy-row-icon" aria-hidden="true">
                    <ShieldCheck size={19} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Standard' : 'Standar'}
                  </span>
                  <span className="agy-row-value">
                    {activeStd.shortLabel}
                  </span>
                </div>

                <div className="agy-plan-cta-wrap">
                  <button
                    id="btn-settings-open-tour"
                    type="button"
                    className="agy-pill-btn-primary"
                    onClick={() => {
                      onClose()
                      setShowOnboarding(true)
                    }}
                  >
                    {isEn ? 'Open Starter Guide' : 'Buka Panduan Pemula'}
                  </button>
                </div>

                <div className="agy-row-divider agy-row-divider-inset" />

                <button
                  id="settings-tab-standards"
                  type="button"
                  className="agy-row"
                  onClick={() => setPage('standards')}
                >
                  <span className="agy-row-label agy-row-label-indent">
                    {isEn ? 'Manage voltage & standard' : 'Atur standar & tegangan'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" aria-hidden="true" />
                </button>
              </div>

              {/* Core Navigation Group (like Usage / Manage plugins) */}
              <div className="agy-group-card">
                <button
                  id="settings-tab-general"
                  type="button"
                  className="agy-row"
                  onClick={() => setPage('general')}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Globe size={19} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Language & learning' : 'Bahasa & belajar'}
                  </span>
                  <span className="agy-row-value">
                    {locale === 'id' ? 'ID' : 'EN'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" aria-hidden="true" />
                </button>

                <div className="agy-row-divider" />

                <button
                  id="settings-tab-ai"
                  type="button"
                  className="agy-row"
                  onClick={() => setPage('ai')}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Bot size={19} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'AI & agent network' : 'AI & jaringan agen'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" aria-hidden="true" />
                </button>
              </div>

              {/* Single-row Cards (like Appearance / Permissions) */}
              <div className="agy-group-card">
                <button
                  id="settings-tab-appearance"
                  type="button"
                  className="agy-row"
                  onClick={() => setPage('appearance')}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Contrast size={19} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Appearance & wires' : 'Tampilan & kabel'}
                  </span>
                  <span className="agy-row-value">
                    {theme === 'light'
                      ? isEn
                        ? 'Light'
                        : 'Terang'
                      : isEn
                        ? 'Dark'
                        : 'Gelap'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" aria-hidden="true" />
                </button>
              </div>

              <div className="agy-group-card">
                <button
                  id="settings-tab-data"
                  type="button"
                  className="agy-row"
                  onClick={() => setPage('data')}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <FolderOpen size={19} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Saved projects' : 'Proyek tersimpan'}
                  </span>
                  <span className="agy-row-value">{savedProjectsCount}</span>
                  <ChevronRight size={17} className="agy-chevron" aria-hidden="true" />
                </button>
              </div>

              {/* Section: Preferences & Audio Toggle */}
              <div className="agy-section-label">
                {isEn ? 'Preferences & safety' : 'Preferensi & suara'}
              </div>

              <div className="agy-group-card agy-toggle-card">
                <div className="agy-toggle-row">
                  <span className="agy-row-label">
                    {isEn ? 'Lab sound effects' : 'Efek suara lab'}
                  </span>
                  <button
                    id="btn-settings-sound-toggle"
                    type="button"
                    role="switch"
                    aria-checked={soundEnabled}
                    aria-label={isEn ? 'Toggle lab sound effects' : 'Aktifkan efek suara lab'}
                    className={`agy-switch ${soundEnabled ? 'is-on' : ''}`}
                    onClick={toggleSound}
                  >
                    <span className="agy-switch-thumb" aria-hidden="true" />
                  </button>
                </div>
                <p className="agy-toggle-desc">
                  {isEn
                    ? 'Play realistic switch clicks, MCB breaker snaps, and short-circuit warning tones while wiring.'
                    : 'Putar suara klik saklar, tuas MCB, dan peringatan korsleting saat merangkai kabel.'}
                </p>
              </div>

              {/* Numbered Backup Steps Card + Primary Pill Button (matching screenshot 2) */}
              <div className="agy-group-card agy-steps-card">
                <ol className="agy-numbered-list">
                  <li>
                    <span className="agy-step-circle">1</span>
                    <span>
                      {isEn
                        ? 'Save your board in the Saved Projects bank'
                        : 'Simpan rangkaian di Bank Proyek lokal'}
                    </span>
                  </li>
                  <li>
                    <span className="agy-step-circle">2</span>
                    <span>
                      {isEn
                        ? 'Export a portable .json backup file'
                        : 'Ekspor cadangan ke file .json portabel'}
                    </span>
                  </li>
                  <li>
                    <span className="agy-step-circle">3</span>
                    <span>
                      {isEn
                        ? 'Share or re-import on any device'
                        : 'Bagikan atau impor ulang di perangkat lain'}
                    </span>
                  </li>
                </ol>
                <button
                  type="button"
                  className="agy-pill-btn-primary"
                  onClick={() => {
                    onExportJson()
                    onClose()
                  }}
                >
                  {isEn ? 'Export JSON backup' : 'Ekspor cadangan JSON'}
                </button>
              </div>

              {/* About & Info Card (matching screenshot 2 bottom card) */}
              <div className="agy-group-card">
                <div className="agy-row agy-row-static">
                  <span className="agy-row-icon" aria-hidden="true">
                    <Info size={19} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Version' : 'Versi'}
                  </span>
                  <span className="agy-row-value agy-mono-val">
                    2026.12.28
                  </span>
                </div>

                <div className="agy-row-divider" />

                <button
                  type="button"
                  className="agy-row"
                  onClick={() => {
                    onClose()
                    onImportJson()
                  }}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Upload size={18} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Import JSON file' : 'Impor file JSON'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" aria-hidden="true" />
                </button>

                <div className="agy-row-divider" />

                <button
                  type="button"
                  className="agy-row"
                  onClick={() => void handleCopyDebug()}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    {copiedDebug ? (
                      <Check size={18} strokeWidth={2.2} color="#16A34A" />
                    ) : (
                      <Copy size={18} strokeWidth={1.8} />
                    )}
                  </span>
                  <span className="agy-row-label">
                    {copiedDebug
                      ? isEn
                        ? 'Debug info copied'
                        : 'Info debug tersalin'
                      : isEn
                        ? 'Copy debug info'
                        : 'Salin info debug'}
                  </span>
                </button>

                <div className="agy-row-divider" />

                <button
                  type="button"
                  className="agy-row"
                  onClick={() => setPage('licenses')}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Sparkles size={18} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Electrical standards & credits' : 'Standar listrik & lisensi'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* SUB-PAGE: GENERAL (Language & Skill Tier) */}
          {page === 'general' && (
            <div className="agy-settings-stack">
              <div className="agy-section-label">
                {isEn ? 'Interface language' : 'Bahasa antarmuka'}
              </div>
              <div className="agy-group-card">
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => setLocale('id')}
                >
                  <span className="agy-row-label">Bahasa Indonesia</span>
                  {locale === 'id' && (
                    <Check size={18} color="#2C6ECB" strokeWidth={2.4} />
                  )}
                </button>
                <div className="agy-row-divider" />
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => setLocale('en')}
                >
                  <span className="agy-row-label">English</span>
                  {locale === 'en' && (
                    <Check size={18} color="#2C6ECB" strokeWidth={2.4} />
                  )}
                </button>
              </div>

              <div className="agy-section-label">
                {isEn ? 'Learning mode' : 'Mode kemampuan'}
              </div>
              <div className="agy-group-card">
                {tiers.map((tier, idx) => (
                  <div key={tier.id}>
                    {idx > 0 && <div className="agy-row-divider" />}
                    <button
                      type="button"
                      className="agy-row agy-row-tall"
                      onClick={() => selectSkillTier(tier.id)}
                    >
                      <span className="agy-row-stack">
                        <span className="agy-row-label">
                          {isEn ? tier.labelEn : tier.labelId}
                        </span>
                        <span className="agy-row-desc">
                          {isEn ? tier.descEn : tier.descId}
                        </span>
                      </span>
                      {skillTier === tier.id && (
                        <Check size={18} color="#2C6ECB" strokeWidth={2.4} />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-PAGE: STANDARDS */}
          {page === 'standards' && (
            <div className="agy-settings-stack">
              <div className="agy-section-label">
                {isEn ? 'Regional electrical standard' : 'Standar negara & tegangan'}
              </div>
              <div className="agy-group-card">
                {REGIONAL_STANDARD_LIST.map((std, idx) => (
                  <div key={std.id}>
                    {idx > 0 && <div className="agy-row-divider" />}
                    <button
                      type="button"
                      className="agy-row agy-row-tall"
                      onClick={() => setRegionalStandard(std.id as RegionalStandardId)}
                    >
                      <span className="agy-row-stack">
                        <span className="agy-row-label">{std.shortLabel}</span>
                        <span className="agy-row-desc">
                          {std.countrySummary} · {std.voltage}V · {std.frequencyHz} ·{' '}
                          {std.socketRating}
                        </span>
                      </span>
                      {regionalStandard === std.id && (
                        <Check size={18} color="#2C6ECB" strokeWidth={2.4} />
                      )}
                    </button>
                  </div>
                ))}
              </div>

              <div className="agy-group-card agy-toggle-card">
                <div className="agy-toggle-row">
                  <span className="agy-row-label">
                    {isEn ? 'Safety Interlock (K3)' : 'Proteksi K3 aktif'}
                  </span>
                  <ShieldCheck size={18} color="#16A34A" aria-hidden="true" />
                </div>
                <p className="agy-toggle-desc">
                  {isEn
                    ? 'Turn OFF the Main MCB (0V) before editing wires, matching real-world lockout/tagout practice.'
                    : 'Matikan MCB utama (0V) sebelum mengubah kabel, mengikuti prosedur keselamatan kerja listrik nyata.'}
                </p>
              </div>
            </div>
          )}

          {/* SUB-PAGE: APPEARANCE & WIRES */}
          {page === 'appearance' && (
            <div className="agy-settings-stack">
              <div className="agy-section-label">
                {isEn ? 'Theme' : 'Tema aplikasi'}
              </div>
              <div className="agy-group-card">
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => {
                    if (theme !== 'light') toggleTheme()
                  }}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Sun size={18} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Light mode' : 'Terang'}
                  </span>
                  {theme === 'light' && (
                    <Check size={18} color="#2C6ECB" strokeWidth={2.4} />
                  )}
                </button>
                <div className="agy-row-divider" />
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => {
                    if (theme !== 'dark') toggleTheme()
                  }}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Moon size={18} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Dark mode' : 'Gelap'}
                  </span>
                  {theme === 'dark' && (
                    <Check size={18} color="#2C6ECB" strokeWidth={2.4} />
                  )}
                </button>
              </div>

              <div className="agy-section-label">
                {isEn ? 'Default cable routing' : 'Gaya jalur kabel default'}
              </div>
              <div className="agy-group-card">
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => setWireRoutingStyle('duct90')}
                >
                  <span className="agy-row-label">
                    {isEn ? '90° panel conduit' : 'Siku 90° rapi ala panel'}
                  </span>
                  {wireRoutingStyle === 'duct90' && (
                    <Check size={18} color="#2C6ECB" strokeWidth={2.4} />
                  )}
                </button>
                <div className="agy-row-divider" />
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => setWireRoutingStyle('curved')}
                >
                  <span className="agy-row-label">
                    {isEn ? 'Smooth curved wire' : 'Lengkung natural'}
                  </span>
                  {wireRoutingStyle === 'curved' && (
                    <Check size={18} color="#2C6ECB" strokeWidth={2.4} />
                  )}
                </button>
              </div>

              <div className="agy-section-label">
                {isEn ? 'Custom wire colors' : 'Warna isolasi kabel'}
              </div>
              <div className="agy-group-card agy-toggle-card">
                <div className="agy-wire-seg">
                  {wireTypeOptions.map((wt) => (
                    <button
                      key={wt.id}
                      type="button"
                      className={`agy-wire-seg-btn ${colorTargetWire === wt.id ? 'is-active' : ''}`}
                      onClick={() => setColorTargetWire(wt.id)}
                    >
                      <span
                        className="settings-color-dot"
                        style={{
                          backgroundColor:
                            wireColorOverrides[wt.id] ?? DEFAULT_WIRE_COLORS[wt.id],
                        }}
                      />
                      <span>{isEn ? wt.labelEn : wt.labelId}</span>
                    </button>
                  ))}
                </div>

                <div className="settings-swatch-row">
                  {MARKET_WIRE_COLORS.map((sw) => {
                    const activeHex =
                      wireColorOverrides[colorTargetWire] ??
                      DEFAULT_WIRE_COLORS[colorTargetWire]
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        className={
                          activeHex.toLowerCase() === sw.hex.toLowerCase()
                            ? 'settings-swatch-btn active'
                            : 'settings-swatch-btn'
                        }
                        style={{ backgroundColor: sw.hex }}
                        title={isEn ? sw.nameEn : sw.nameId}
                        aria-label={isEn ? sw.nameEn : sw.nameId}
                        onClick={() => setWireColor(colorTargetWire, sw.hex)}
                      />
                    )
                  })}
                </div>

                <button
                  type="button"
                  className="agy-row agy-reset-link-row"
                  onClick={resetWireColors}
                >
                  <Palette size={16} strokeWidth={1.8} />
                  <span>{isEn ? 'Reset to PUIL defaults' : 'Kembalikan warna standar'}</span>
                  <RotateCcw size={14} className="agy-chevron" />
                </button>
              </div>
            </div>
          )}

          {/* SUB-PAGE: AI & AGENT NETWORK */}
          {page === 'ai' && (
            <div className="agy-settings-stack">
              <div className="agy-group-card agy-toggle-card">
                <div className="agy-toggle-row">
                  <span className="agy-row-label">
                    {isEn ? 'Hybrid 3-Agent Mentor' : 'Mentor AI 3-Agent'}
                  </span>
                  <Bot size={18} color="#2C6ECB" aria-hidden="true" />
                </div>
                <p className="agy-toggle-desc">
                  {isEn
                    ? 'Safety checks and repair steps run 100% locally in your browser with zero latency. Optionally connect an API key or Otari in the 3-Agent Network.'
                    : 'Pemeriksaan keamanan & langkah perbaikan berjalan 100% lokal di browser tanpa API key. Opsional: hubungkan API key atau Otari lewat Jaringan 3-Agent.'}
                </p>
                <div className="agy-plan-cta-wrap agy-cta-flush">
                  <button
                    id="btn-settings-open-agentic"
                    type="button"
                    className="agy-pill-btn-primary"
                    onClick={() => {
                      onClose()
                      onOpenAgenticWeb()
                    }}
                  >
                    {isEn ? 'Open 3-Agent Network' : 'Buka Jaringan 3-Agent'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SUB-PAGE: PROJECTS & DATA */}
          {page === 'data' && (
            <div className="agy-settings-stack">
              <div className="agy-group-card">
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => {
                    onClose()
                    onOpenSaveModal()
                  }}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <FolderOpen size={18} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Open saved projects' : 'Buka bank proyek'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" />
                </button>
                <div className="agy-row-divider" />
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => {
                    onExportJson()
                    onClose()
                  }}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Download size={18} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Export JSON backup' : 'Ekspor file JSON'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" />
                </button>
                <div className="agy-row-divider" />
                <button
                  type="button"
                  className="agy-row"
                  onClick={() => {
                    onClose()
                    onImportJson()
                  }}
                >
                  <span className="agy-row-icon" aria-hidden="true">
                    <Upload size={18} strokeWidth={1.8} />
                  </span>
                  <span className="agy-row-label">
                    {isEn ? 'Import JSON file' : 'Impor file JSON'}
                  </span>
                  <ChevronRight size={17} className="agy-chevron" />
                </button>
              </div>

              <div className="agy-group-card agy-toggle-card">
                <div className="agy-toggle-row">
                  <span className="agy-row-label">
                    {isEn ? 'Module progress' : 'Progres modul latihan'}
                  </span>
                  <span className="agy-row-value agy-mono-val">
                    {completedExercises.length}/11
                  </span>
                </div>
                <p className="agy-toggle-desc">
                  {isEn
                    ? 'Progress is stored locally on this device.'
                    : 'Seluruh progres latihan disimpan lokal di perangkat ini.'}
                </p>
              </div>
            </div>
          )}

          {/* SUB-PAGE: STANDARDS & LICENSES */}
          {page === 'licenses' && (
            <div className="agy-settings-stack">
              <div className="agy-group-card agy-toggle-card">
                <div className="agy-toggle-row">
                  <span className="agy-row-label">PUIL 2011 / IEC 60364</span>
                  <GraduationCap size={18} color="#2C6ECB" aria-hidden="true" />
                </div>
                <p className="agy-toggle-desc">
                  {isEn
                    ? 'Educational electrical simulation rules reference IEC 60364, IEC 60898 (MCB), and Indonesia PUIL 2011 safety guidelines.'
                    : 'Simulasi edukatif FuseRay merujuk pada standar keselamatan instalasi listrik IEC 60364, IEC 60898 (MCB), dan PUIL 2011.'}
                </p>
              </div>
              <div className="agy-group-card agy-toggle-card">
                <div className="agy-toggle-row">
                  <span className="agy-row-label">Open Source Stack</span>
                  <span className="agy-row-value agy-mono-val">MIT</span>
                </div>
                <p className="agy-toggle-desc">
                  {isEn
                    ? 'Built with React, TypeScript, Vite, Zustand, and Lucide Icons.'
                    : 'Dibangun menggunakan React, TypeScript, Vite, Zustand, dan Lucide Icons.'}
                </p>
              </div>
            </div>
          )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
