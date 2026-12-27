import { useState } from 'react'
import {
  Bot,
  Database,
  Download,
  FolderOpen,
  Globe,
  GraduationCap,
  Moon,
  Palette,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  Upload,
  Volume2,
  VolumeX,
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

interface SettingsModalProps {
  open: boolean
  onClose: () => void
  onOpenAgenticWeb: () => void
  onOpenSaveModal: () => void
  onExportJson: () => void
  onImportJson: () => void
  initialTab?: SettingsTabId
}

export function SettingsModal({
  open,
  onClose,
  onOpenAgenticWeb,
  onOpenSaveModal,
  onExportJson,
  onImportJson,
  initialTab = 'general',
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

  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab)
  const [colorTargetWire, setColorTargetWire] = useState<WireType>(selectedWireType)

  if (!open) return null

  const isEn = locale === 'en'
  const activeStd = REGIONAL_STANDARDS[regionalStandard]

  const tabs: Array<{
    id: SettingsTabId
    labelEn: string
    labelId: string
    icon: typeof Settings
  }> = [
    { id: 'general', labelEn: 'General & Learning', labelId: 'Umum & Belajar', icon: Settings },
    { id: 'standards', labelEn: 'Standards & Safety', labelId: 'Standar & Listrik', icon: Zap },
    { id: 'appearance', labelEn: 'Appearance & Wires', labelId: 'Tampilan & Kabel', icon: Palette },
    { id: 'ai', labelEn: 'AI & Agent Network', labelId: 'AI & Jaringan Agen', icon: Bot },
    { id: 'data', labelEn: 'Data & Projects', labelId: 'Data & Proyek', icon: Database },
  ]

  const tiers: Array<{ id: SkillTier; labelEn: string; labelId: string; descEn: string; descId: string }> = [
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

  const wireTypeOptions: Array<{ id: WireType; labelEn: string; labelId: string }> = [
    { id: 'L1', labelEn: 'Phase (L1)', labelId: 'Fasa (L1)' },
    { id: 'N', labelEn: 'Neutral (N)', labelId: 'Netral (N)' },
    { id: 'PE', labelEn: 'Ground (PE)', labelId: 'Ground (PE)' },
  ]

  return (
    <div
      id="settings-modal-backdrop"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="settings-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-modal-header">
          <div className="settings-modal-title-group">
            <span className="settings-modal-icon" aria-hidden="true">
              <Settings size={17} />
            </span>
            <div>
              <h2 id="settings-modal-title">
                {isEn ? 'FuseRay Settings' : 'Pengaturan FuseRay'}
              </h2>
              <p>
                {isEn
                  ? 'Customize language, electrical standards, cable appearance, and AI.'
                  : 'Atur bahasa, standar kelistrikan, tampilan kabel, dan asisten AI.'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-settings"
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label={isEn ? 'Close settings' : 'Tutup pengaturan'}
          >
            <X size={16} />
          </button>
        </div>

        <div className="settings-modal-body">
          <nav className="settings-sidebar" aria-label="Settings categories">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  id={`settings-tab-${tab.id}`}
                  type="button"
                  className={
                    activeTab === tab.id
                      ? 'settings-nav-btn settings-nav-active'
                      : 'settings-nav-btn'
                  }
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={15} />
                  <span>{isEn ? tab.labelEn : tab.labelId}</span>
                </button>
              )
            })}
          </nav>

          <div className="settings-content">
            {activeTab === 'general' && (
              <div className="settings-section-stack">
                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>
                      <Globe size={14} /> {isEn ? 'Interface Language' : 'Bahasa Antarmuka'}
                    </strong>
                    <span>
                      {isEn
                        ? 'Switch all menus, component labels, and AI guidance.'
                        : 'Ubah seluruh menu, label alat, dan panduan Mentor AI.'}
                    </span>
                  </div>
                  <div className="settings-segmented">
                    <button
                      type="button"
                      aria-pressed={locale === 'id'}
                      className={locale === 'id' ? 'settings-seg-btn active' : 'settings-seg-btn'}
                      onClick={() => setLocale('id')}
                    >
                      Indonesia
                    </button>
                    <button
                      type="button"
                      aria-pressed={locale === 'en'}
                      className={locale === 'en' ? 'settings-seg-btn active' : 'settings-seg-btn'}
                      onClick={() => setLocale('en')}
                    >
                      English
                    </button>
                  </div>
                </div>

                <div className="settings-row settings-row-col">
                  <div className="settings-row-info">
                    <strong>
                      <GraduationCap size={14} /> {isEn ? 'Learning Mode' : 'Mode Kemampuan'}
                    </strong>
                    <span>
                      {isEn
                        ? 'Adjusts hint depth and onboarding explanations.'
                        : 'Menyesuaikan kedalaman petunjuk dan istilah listrik.'}
                    </span>
                  </div>
                  <div className="settings-tier-grid">
                    {tiers.map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        aria-pressed={skillTier === tier.id}
                        className={
                          skillTier === tier.id
                            ? 'settings-tier-card active'
                            : 'settings-tier-card'
                        }
                        onClick={() => selectSkillTier(tier.id)}
                      >
                        <strong>{isEn ? tier.labelEn : tier.labelId}</strong>
                        <span>{isEn ? tier.descEn : tier.descId}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>
                      {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}{' '}
                      {isEn ? 'Lab Sound Effects' : 'Efek Suara Lab'}
                    </strong>
                    <span>
                      {isEn
                        ? 'Switch clicks, MCB snaps, and short-circuit audio feedback.'
                        : 'Suara klik saklar, tuas MCB, dan peringatan korsleting.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-pressed={soundEnabled}
                    className={soundEnabled ? 'settings-toggle-pill on' : 'settings-toggle-pill'}
                    onClick={toggleSound}
                  >
                    {soundEnabled
                      ? isEn
                        ? 'Active'
                        : 'Aktif'
                      : isEn
                        ? 'Muted'
                        : 'Bisu'}
                  </button>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>{isEn ? 'Interactive Starter Tour' : 'Tur Panduan Pemula'}</strong>
                    <span>
                      {isEn
                        ? 'Replay the beginner introduction & interactive button walkthrough.'
                        : 'Buka ulang pengenalan dasar listrik & tur tombol interaktif.'}
                    </span>
                  </div>
                  <button
                    id="btn-settings-open-tour"
                    type="button"
                    className="settings-action-btn"
                    onClick={() => {
                      onClose()
                      setShowOnboarding(true)
                    }}
                  >
                    <GraduationCap size={14} />
                    <span>{isEn ? 'Open Starter Guide' : 'Buka Panduan Pemula'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'standards' && (
              <div className="settings-section-stack">
                <div className="settings-row settings-row-col">
                  <div className="settings-row-info">
                    <strong>
                      <Zap size={14} />{' '}
                      {isEn ? 'Regional Electrical Standard' : 'Standar Negara & Tegangan'}
                    </strong>
                    <span>
                      {isEn
                        ? 'Automatically updates supply voltage, frequency, socket type, and default wire colors.'
                        : 'Otomatis menyesuaikan tegangan PLN, frekuensi, tipe stop kontak, dan warna kabel standar.'}
                    </span>
                  </div>
                  <div className="settings-std-grid">
                    {REGIONAL_STANDARD_LIST.map((std) => (
                      <button
                        key={std.id}
                        type="button"
                        aria-pressed={regionalStandard === std.id}
                        className={
                          regionalStandard === std.id
                            ? 'settings-std-card active'
                            : 'settings-std-card'
                        }
                        onClick={() => setRegionalStandard(std.id as RegionalStandardId)}
                      >
                        <strong>{std.shortLabel}</strong>
                        <span>{std.countrySummary}</span>
                        <small>
                          {std.voltage}V · {std.frequencyHz} · {std.socketRating}
                        </small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-info-callout">
                  <ShieldCheck size={16} />
                  <div>
                    <strong>
                      {isEn
                        ? `Active Standard: ${activeStd.shortLabel}`
                        : `Standar Aktif: ${activeStd.shortLabel}`}
                    </strong>
                    <p>
                      {isEn
                        ? 'Safety Interlock is active: turn OFF the Main MCB (0V) before editing wires, matching real-world lockout/tagout practice.'
                        : 'Proteksi K3 aktif: matikan MCB utama (0V) sebelum mengubah kabel, mengikuti prosedur keselamatan kerja listrik nyata.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div className="settings-section-stack">
                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>
                      {theme === 'light' ? <Sun size={14} /> : <Moon size={14} />}{' '}
                      {isEn ? 'Application Theme' : 'Tema Aplikasi'}
                    </strong>
                    <span>
                      {isEn
                        ? 'Choose between crisp Light Studio or Dark Engineering workbench.'
                        : 'Pilih tampilan Terang yang bersih atau Gelap yang nyaman di mata.'}
                    </span>
                  </div>
                  <div className="settings-segmented">
                    <button
                      type="button"
                      aria-pressed={theme === 'light'}
                      className={theme === 'light' ? 'settings-seg-btn active' : 'settings-seg-btn'}
                      onClick={() => {
                        if (theme !== 'light') toggleTheme()
                      }}
                    >
                      <Sun size={13} /> {isEn ? 'Light' : 'Terang'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={theme === 'dark'}
                      className={theme === 'dark' ? 'settings-seg-btn active' : 'settings-seg-btn'}
                      onClick={() => {
                        if (theme !== 'dark') toggleTheme()
                      }}
                    >
                      <Moon size={13} /> {isEn ? 'Dark' : 'Gelap'}
                    </button>
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>{isEn ? 'Default Cable Routing' : 'Gaya Jalur Kabel Default'}</strong>
                    <span>
                      {isEn
                        ? 'Orthogonal 90° panel conduit bends or smooth organic curves.'
                        : 'Tekukan siku 90° rapi ala panel listrik atau lengkung natural.'}
                    </span>
                  </div>
                  <div className="settings-segmented">
                    <button
                      type="button"
                      aria-pressed={wireRoutingStyle === 'duct90'}
                      className={
                        wireRoutingStyle === 'duct90'
                          ? 'settings-seg-btn active'
                          : 'settings-seg-btn'
                      }
                      onClick={() => setWireRoutingStyle('duct90')}
                    >
                      {isEn ? '90° Panel' : 'Siku 90°'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={wireRoutingStyle === 'curved'}
                      className={
                        wireRoutingStyle === 'curved'
                          ? 'settings-seg-btn active'
                          : 'settings-seg-btn'
                      }
                      onClick={() => setWireRoutingStyle('curved')}
                    >
                      {isEn ? 'Curved' : 'Lengkung'}
                    </button>
                  </div>
                </div>

                <div className="settings-row settings-row-col">
                  <div className="settings-row-head-inline">
                    <div className="settings-row-info">
                      <strong>{isEn ? 'Custom Wire Colors' : 'Kustomisasi Warna Kabel'}</strong>
                      <span>
                        {isEn
                          ? 'Pick custom PVC insulation colors for Phase, Neutral, or Ground.'
                          : 'Ubah warna isolasi PVC untuk Fasa, Netral, atau Ground.'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="settings-action-btn"
                      onClick={resetWireColors}
                    >
                      <RotateCcw size={13} />
                      <span>{isEn ? 'Reset Default' : 'Reset Standar'}</span>
                    </button>
                  </div>

                  <div className="settings-wire-tabs">
                    {wireTypeOptions.map((wt) => (
                      <button
                        key={wt.id}
                        type="button"
                        aria-pressed={colorTargetWire === wt.id}
                        className={
                          colorTargetWire === wt.id
                            ? 'settings-seg-btn active'
                            : 'settings-seg-btn'
                        }
                        onClick={() => setColorTargetWire(wt.id)}
                      >
                        <span
                          className="settings-color-dot"
                          style={{
                            backgroundColor:
                              wireColorOverrides[wt.id] ?? DEFAULT_WIRE_COLORS[wt.id],
                          }}
                        />
                        {isEn ? wt.labelEn : wt.labelId}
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
                </div>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="settings-section-stack">
                <div className="settings-info-callout">
                  <Bot size={16} />
                  <div>
                    <strong>
                      {isEn
                        ? 'FuseRay 3-Agent AI Mentor (Hybrid Offline + Cloud)'
                        : 'Mentor AI 3-Agent FuseRay (Hibrida Lokal + Cloud)'}
                    </strong>
                    <p>
                      {isEn
                        ? 'Deterministic PUIL/IEC Inspector and Fault Troubleshooter run 100% locally in your browser with 0ms latency. Optionally connect an API key or Otari in the Agent Network modal.'
                        : 'Inspektor PUIL/IEC & Diagnosa Gangguan berjalan 100% lokal di browser tanpa API key. Anda juga dapat menghubungkan Kunci API atau Otari di modal Jaringan 3-Agent.'}
                    </p>
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>
                      {isEn ? 'Open Agentic Web (3-Agent Network)' : 'Jaringan 3-Agent (Open Agentic Web)'}
                    </strong>
                    <span>
                      {isEn
                        ? 'Configure LLM keys (OpenAI / Gemini / Otari) and inspect agent manifests.'
                        : 'Atur kunci API model AI dan lihat spesifikasi manifest jaringan agen.'}
                    </span>
                  </div>
                  <button
                    id="btn-settings-open-agentic"
                    type="button"
                    className="settings-action-btn settings-action-primary"
                    onClick={() => {
                      onClose()
                      onOpenAgenticWeb()
                    }}
                  >
                    <Bot size={14} />
                    <span>{isEn ? 'Open 3-Agent Network' : 'Buka Jaringan 3-Agent'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'data' && (
              <div className="settings-section-stack">
                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>{isEn ? 'Saved Projects Bank' : 'Bank Proyek Tersimpan'}</strong>
                    <span>
                      {isEn
                        ? 'Manage, rename, or load your locally saved circuits.'
                        : 'Kelola, ubah nama, atau muat ulang rangkaian tersimpan.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="settings-action-btn"
                    onClick={() => {
                      onClose()
                      onOpenSaveModal()
                    }}
                  >
                    <FolderOpen size={14} />
                    <span>{isEn ? 'Open Saved Projects' : 'Buka Proyek'}</span>
                  </button>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>{isEn ? 'Export / Import JSON' : 'Ekspor / Impor JSON'}</strong>
                    <span>
                      {isEn
                        ? 'Back up or share your current wiring board as a portable .json file.'
                        : 'Cadangkan atau bagikan papan rangkaian Anda sebagai file .json.'}
                    </span>
                  </div>
                  <div className="settings-inline-actions">
                    <button
                      type="button"
                      className="settings-action-btn"
                      onClick={() => {
                        onExportJson()
                        onClose()
                      }}
                    >
                      <Download size={14} />
                      <span>{isEn ? 'Export' : 'Ekspor'}</span>
                    </button>
                    <button
                      type="button"
                      className="settings-action-btn"
                      onClick={() => {
                        onClose()
                        onImportJson()
                      }}
                    >
                      <Upload size={14} />
                      <span>{isEn ? 'Import' : 'Impor'}</span>
                    </button>
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <strong>{isEn ? 'Module Progress' : 'Progres Modul Latihan'}</strong>
                    <span>
                      {isEn
                        ? `${completedExercises.length} of 11 modules completed on this device.`
                        : `${completedExercises.length} dari 11 modul selesai di perangkat ini.`}
                    </span>
                  </div>
                  <span className="settings-progress-badge">
                    {completedExercises.length}/11
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
