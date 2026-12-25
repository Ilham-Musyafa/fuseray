import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Moon,
  Paintbrush,
  Power,
  RotateCcw,
  ShieldAlert,
  Sun,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react'
import {
  type MentorPipelineResult,
  runMentorPipeline,
} from './agents/mentorPipeline'
import { WiringBoard25D } from './components/board/WiringBoard25D'
import { MentorPanel } from './components/mentor/MentorPanel'
import { LIGHTING_LAYOUTS } from './data/lightingExercises'
import { solveCircuit } from './engine/circuitSolver'
import { EXERCISES, TRANSLATIONS, WIRE_SPECS } from './i18n/translations'
import { DEFAULT_WIRE_COLORS, useLabStore } from './store/useLabStore'
import type { CircuitLoadoutJson, ExerciseId } from './types/circuit'

const QUICK_WIRE_SWATCHES = [
  { hex: '#D97706', label: 'IEC Brown (L1)' },
  { hex: '#DC2626', label: 'Red (R / Phase)' },
  { hex: '#1E293B', label: 'Black (S / L2)' },
  { hex: '#38BDF8', label: 'IEC Blue (N)' },
  { hex: '#EAB308', label: 'Yellow (Control)' },
  { hex: '#9333EA', label: 'Purple (Traveler)' },
]

export function App() {
  const {
    locale,
    theme,
    activeExercise,
    selectedWireType,
    wireColorOverrides,
    paintMode,
    mcbClosed,
    torTripped,
    wires,
    switchStates,
    selectedComponentId,
    setLocale,
    toggleTheme,
    setActiveExercise,
    setSelectedWireType,
    setWireColor,
    resetWireColors,
    togglePaintMode,
    toggleMcb,
    loadPreset,
    loadCustomLoadout,
    clearWires,
  } = useLabStore()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [mentorReport, setMentorReport] = useState<MentorPipelineResult | null>(
    null,
  )
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const handleExportLoadout = () => {
    const payload: CircuitLoadoutJson = {
      schemaVersion: 'fuseray-loadout/v1',
      exportedAt: new Date().toISOString(),
      exerciseId: activeExercise,
      mcbClosed,
      wires: wires.map(
        ({
          fromComponentId,
          fromPinId,
          toComponentId,
          toPinId,
          wireType,
          customColor,
        }) => ({
          fromComponentId,
          fromPinId,
          toComponentId,
          toPinId,
          wireType,
          ...(customColor ? { customColor } : {}),
        }),
      ),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fuseray-${activeExercise}-loadout.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportLoadout = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<CircuitLoadoutJson>
        if (
          parsed.exerciseId &&
          Array.isArray(parsed.wires) &&
          parsed.exerciseId in LIGHTING_LAYOUTS
        ) {
          const meta = EXERCISES.find((ex) => ex.id === parsed.exerciseId)
          if (meta) {
            loadCustomLoadout(
              meta.id,
              meta.moduleId,
              parsed.wires,
              parsed.mcbClosed ?? true,
            )
          }
        }
      } catch {
        // Ignore malformed JSON silently
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const t = TRANSLATIONS[locale]
  const currentLayout = LIGHTING_LAYOUTS[activeExercise]

  const sim = useMemo(
    () =>
      solveCircuit(
        currentLayout.components,
        wires,
        mcbClosed,
        switchStates,
        torTripped,
      ),
    [currentLayout.components, wires, mcbClosed, switchStates, torTripped],
  )

  const handleManualAnalyze = useCallback(async () => {
    setIsAnalyzing(true)
    try {
      const result = await runMentorPipeline({
        exerciseId: activeExercise,
        locale,
        components: currentLayout.components,
        wires,
        mcbClosed,
        sim,
        selectedComponentId,
        useLiveAdaption: true,
      })
      setMentorReport(result)
    } finally {
      setIsAnalyzing(false)
    }
  }, [
    activeExercise,
    locale,
    currentLayout.components,
    wires,
    mcbClosed,
    sim,
    selectedComponentId,
  ])

  useEffect(() => {
    let cancelled = false
    void runMentorPipeline({
      exerciseId: activeExercise,
      locale,
      components: currentLayout.components,
      wires,
      mcbClosed,
      sim,
      selectedComponentId,
      useLiveAdaption: false,
    }).then((result) => {
      if (!cancelled) {
        setMentorReport(result)
      }
    })
    return () => {
      cancelled = true
    }
  }, [
    activeExercise,
    locale,
    currentLayout.components,
    wires,
    mcbClosed,
    sim,
    selectedComponentId,
  ])

  const thirdPresetLabel =
    activeExercise === 'motor-dol'
      ? locale === 'en'
        ? 'Missing 13–14 Latch'
        : 'Lupa Pengunci 13–14'
      : t.presetNeutralSwitch

  return (
    <div className="pro-shell" data-theme={theme}>
      {/* Style 3 Floating Top Toolbar */}
      <header className="floating-topbar">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <Zap size={17} strokeWidth={2.5} />
          </div>
          <h1 className="brand-title">
            Fuse<span className="brand-title-accent">Ray</span>
          </h1>
        </div>

        <div className="topbar-center">
          <select
            id="exercise-selector"
            className="exercise-select"
            aria-label={t.modulesHeading}
            value={activeExercise}
            onChange={(e) => {
              const nextId = e.target.value as ExerciseId
              const meta = EXERCISES.find((ex) => ex.id === nextId)
              if (meta && meta.ready) {
                setActiveExercise(meta.id, meta.moduleId)
              }
            }}
          >
            {EXERCISES.map((ex) => (
              <option key={ex.id} value={ex.id} disabled={!ex.ready}>
                {ex.moduleId === 'lighting'
                  ? `M1 · L${ex.level} — `
                  : 'M2 · 3Φ — '}
                {locale === 'en' ? ex.titleEn : ex.titleId}
                {!ex.ready ? ` (${t.comingSoon})` : ''}
              </option>
            ))}
          </select>

          <div className="preset-group" aria-label={t.presetsHeading}>
            <button
              id="preset-correct"
              type="button"
              className="preset-chip"
              onClick={() => loadPreset('correct')}
            >
              <CheckCircle2 size={14} color="#16A34A" />
              <span>{t.presetCorrect}</span>
            </button>
            <button
              id="preset-short"
              type="button"
              className="preset-chip"
              onClick={() => loadPreset('short')}
            >
              <AlertTriangle size={14} color="#DC2626" />
              <span>{t.presetShort}</span>
            </button>
            <button
              id="preset-neutral"
              type="button"
              className="preset-chip"
              onClick={() => loadPreset('neutral-switch')}
            >
              <ShieldAlert size={14} color="#D97706" />
              <span>{thirdPresetLabel}</span>
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <span className="standard-pill">{t.standardBadge}</span>

          <div
            className="locale-switcher"
            role="group"
            aria-label="Language selector"
          >
            <button
              id="locale-btn-en"
              type="button"
              className="locale-btn"
              aria-pressed={locale === 'en'}
              onClick={() => setLocale('en')}
            >
              EN
            </button>
            <button
              id="locale-btn-id"
              type="button"
              className="locale-btn"
              aria-pressed={locale === 'id'}
              onClick={() => setLocale('id')}
            >
              ID
            </button>
          </div>

          <button
            id="theme-toggle-btn"
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={
              theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
            }
            title={theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>

      {/* Expansive Center 2.5D Canvas + Floating Right 3-Agent AI Mentor Card */}
      <main className="pro-workspace">
        <section className="canvas-column" aria-label={t.workbenchTitle}>
          <WiringBoard25D sim={sim} />
        </section>

        <MentorPanel
          sim={sim}
          report={mentorReport}
          isRunning={isAnalyzing}
          onRunAnalysis={() => void handleManualAnalyze()}
        />
      </main>

      {/* Style 3 Floating Bottom Conductor, Custom Color & Power Dock */}
      <footer className="floating-dock" aria-label="Wiring controls">
        {WIRE_SPECS.map((wire) => {
          const activeHex = wireColorOverrides[wire.id] ?? wire.colorHex
          const isDefaultPe = wire.id === 'PE' && activeHex === DEFAULT_WIRE_COLORS.PE
          const swatchStyle =
            isDefaultPe && wire.stripeHex
              ? {
                  backgroundImage: `repeating-linear-gradient(135deg, ${activeHex} 0 5px, ${wire.stripeHex} 5px 10px)`,
                }
              : { backgroundColor: activeHex }

          return (
            <button
              key={wire.id}
              id={`wire-${wire.id}`}
              type="button"
              className="wire-pill"
              aria-pressed={selectedWireType === wire.id}
              onClick={() => setSelectedWireType(wire.id)}
            >
              <span
                className="wire-swatch"
                style={swatchStyle}
                aria-hidden="true"
              />
              <span>{locale === 'en' ? wire.labelEn : wire.labelId}</span>
            </button>
          )
        })}

        <span className="dock-divider" aria-hidden="true" />

        {/* Interactive Custom Wire Color Palette + Color Wheel + Paint Mode */}
        <div
          className="color-picker-group"
          role="group"
          aria-label={locale === 'en' ? 'Custom wire color' : 'Pilih warna kabel'}
        >
          {QUICK_WIRE_SWATCHES.map((sw) => {
            const isActive =
              wireColorOverrides[selectedWireType].toLowerCase() ===
              sw.hex.toLowerCase()
            return (
              <button
                key={sw.hex}
                type="button"
                className="color-dot-btn"
                aria-label={sw.label}
                aria-pressed={isActive}
                title={sw.label}
                style={{ backgroundColor: sw.hex }}
                onClick={() => setWireColor(selectedWireType, sw.hex)}
              />
            )
          })}

          <label
            className="custom-color-wheel"
            title={locale === 'en' ? 'Pick any custom wire color' : 'Pilih warna kabel bebas'}
          >
            <input
              id="wire-color-input"
              type="color"
              value={wireColorOverrides[selectedWireType]}
              onChange={(e) => setWireColor(selectedWireType, e.target.value)}
              aria-label={locale === 'en' ? 'Custom wire color picker' : 'Pemilih warna kabel kustom'}
            />
          </label>

          <button
            id="btn-paint-mode"
            type="button"
            className="wire-pill paint-pill"
            aria-pressed={paintMode}
            onClick={togglePaintMode}
            title={
              locale === 'en'
                ? 'Paint Mode: click any existing wire on the board to repaint it'
                : 'Mode Cat: klik kabel yang sudah terpasang untuk mengganti warnanya'
            }
          >
            <Paintbrush size={13} />
            <span>{locale === 'en' ? 'Paint' : 'Cat Kabel'}</span>
          </button>

          {wireColorOverrides[selectedWireType] !==
            DEFAULT_WIRE_COLORS[selectedWireType] && (
            <button
              id="btn-reset-wire-colors"
              type="button"
              className="color-reset-btn"
              onClick={resetWireColors}
              title={locale === 'en' ? 'Reset to IEC/PUIL standard colors' : 'Kembalikan ke warna standar PUIL'}
              aria-label="Reset wire colors to PUIL"
            >
              <RotateCcw size={13} />
            </button>
          )}
        </div>

        <span className="dock-divider" aria-hidden="true" />

        <button
          id="mcb-main-toggle"
          type="button"
          className="mcb-dock-btn"
          aria-pressed={mcbClosed}
          onClick={toggleMcb}
        >
          <Power size={14} />
          <span>
            {t.mcbLabel}: {sim.mcbTripped ? 'TRIP!' : mcbClosed ? t.mcbOn : t.mcbOff}
          </span>
        </button>

        <button
          id="btn-clear-wires"
          type="button"
          className="clear-dock-btn"
          disabled={wires.length === 0}
          onClick={clearWires}
        >
          <Trash2 size={14} />
          <span>{t.clearWires}</span>
        </button>

        <span className="dock-divider" aria-hidden="true" />

        <button
          id="btn-export-json"
          type="button"
          className="wire-pill"
          disabled={wires.length === 0}
          onClick={handleExportLoadout}
          title={locale === 'en' ? 'Export current wiring as JSON loadout' : 'Unduh rangkaian saat ini sebagai file JSON'}
        >
          <Download size={14} />
          <span>{locale === 'en' ? 'Export JSON' : 'Ekspor JSON'}</span>
        </button>

        <button
          id="btn-import-json"
          type="button"
          className="wire-pill"
          onClick={() => fileInputRef.current?.click()}
          title={locale === 'en' ? 'Load a saved FuseRay JSON circuit file' : 'Muat file soal rangkaian JSON FuseRay'}
        >
          <Upload size={14} />
          <span>{locale === 'en' ? 'Import JSON' : 'Impor JSON'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportLoadout}
          style={{ display: 'none' }}
          aria-label="Import FuseRay JSON Loadout"
        />
      </footer>
    </div>
  )
}

export default App
